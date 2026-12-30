// Telnyx REST client + provisioning helpers. Server-only.
// All app SMS sending, number provisioning, and Messaging Profile management
// goes through this module. No Twilio anywhere.

const TELNYX_API = "https://api.telnyx.com/v2";
import { usesSecondaryConnection, SECONDARY_PROFILE_ID, sentDuringFailover, routeOutbound, INTERNATIONAL_PROFILE_ID, isNanpNumber } from "./telnyx-connection";

function apiKey(profileId?: string): string {
  if (usesSecondaryConnection(profileId)) {
    const secondary = process.env.TELNYX_SECONDARY_INACTIVE_API_KEY;
    if (secondary) return secondary;
  }
  if (profileId === INTERNATIONAL_PROFILE_ID) {
    const international = process.env.TELNYX_API_KEY;
    if (international) return international;
  }
  // Primary sending account: every US/Canada number and per-account profile
  // lives here, so provisioning, toll-free and +1 sends must authenticate
  // against it even while international sends use the separate connection.
  const key = process.env.TELNYX_PRIMARY_API_KEY ?? process.env.TELNYX_API_KEY;
  if (!key) throw new Error("Sending connection is not configured");
  return key;
}

export function publicBaseUrl(): string {
  // Must be the canonical origin that does NOT redirect. Provider webhook
  // POSTs are not followed across a 3xx response.
  const configured = (process.env.PUBLIC_BASE_URL ?? "https://xellvio.com").replace(/\/$/, "");
  return configured.replace("https://www.xellvio.com", "https://xellvio.com");
}

export function statusWebhookUrl(): string {
  return `${publicBaseUrl()}/api/public/telnyx-status`;
}
export function inboundWebhookUrl(): string {
  return `${publicBaseUrl()}/api/public/telnyx-inbound`;
}
export function statusWebhookFailoverUrl(): string {
  return "https://project--91d3bf8a-0d22-4b7d-9569-057a8306639a.lovable.app/api/public/telnyx-status";
}

type TelnyxOpts = {
  connectionProfileId?: string;
  method?: string;
  body?: any;
  query?: Record<string, string | number | undefined>;
  /** Stable key so a retried write is never executed twice by the provider. */
  idempotencyKey?: string;
  maxAttempts?: number;
  timeoutMs?: number;
};

// ---------- Pacing + rate-limit handling ----------
// Telnyx rejects bursts with 429 (code 10011). Campaign dispatch can fan out
// dozens of sends at once, so every API call goes through a small gate that
// caps concurrency, spaces requests out, and backs off when the provider says
// we're going too fast. A 429 pauses every in-flight caller, not just the one
// that hit the limit, so a burst settles instead of failing recipient by
// recipient.
// NOTE: these bounds are the real ceiling on campaign throughput. When the
// dispatcher claimed thousands of rows per tick but this gate only let ~25
// requests/second through, the surplus sat at status='sending' and was written
// off as `dispatch_timeout` two minutes later. Keep the gate wide enough for
// verified high-throughput senders, and let the dispatcher size its claims from
// `gateThroughputPerSecond()` below so it never claims more than can be sent.
const MAX_CONCURRENCY = 6;
const MIN_INTERVAL_MS = Math.max(0, Number(process.env.TELNYX_MIN_INTERVAL_MS ?? 4));
const MAX_ATTEMPTS = Math.max(1, Number(process.env.TELNYX_MAX_ATTEMPTS ?? 5));
/** Hard per-request ceiling so one stalled provider call cannot hang the run. */
const REQUEST_TIMEOUT_MS = Math.max(1_000, Number(process.env.TELNYX_REQUEST_TIMEOUT_MS ?? 12_000));
/** Longest a caller may queue behind the concurrency gate. */
const SLOT_WAIT_TIMEOUT_MS = Math.max(1_000, Number(process.env.TELNYX_SLOT_WAIT_TIMEOUT_MS ?? 8_000));

/** Max provider requests per second this process can actually issue. */
export function gateThroughputPerSecond(): number {
  const spacingCap = MIN_INTERVAL_MS > 0 ? 1000 / MIN_INTERVAL_MS : Number.POSITIVE_INFINITY;
  return Math.max(1, Math.min(spacingCap, MAX_CONCURRENCY * 20));
}
/** Max concurrent provider calls this process can actually have in flight. */
export function gateMaxConcurrency(): number {
  return MAX_CONCURRENCY;
}

let active = 0;
let lastStart = 0;
let cooldownUntil = 0;
const waiters: Array<() => void> = [];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

async function acquireSlot(): Promise<void> {
  if (active >= MAX_CONCURRENCY) {
    // Never wait forever. A provider call that never settles used to hold its
    // slot for good, so every queued sender blocked and the whole invocation
    // hung until the runtime killed it (502). Waiting is capped; on expiry we
    // proceed anyway, briefly exceeding the soft concurrency cap instead of
    // deadlocking the run.
    await new Promise<void>((resolve,reject) => {
      let settled = false;
      const waiter = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        const idx = waiters.indexOf(waiter);
        if (idx >= 0) waiters.splice(idx, 1);
        reject(new Error("Sending is temporarily busy. Please retry."));
      }, Math.min(SLOT_WAIT_TIMEOUT_MS,2000));
      waiters.push(waiter);
    });
  }
  active += 1;
  const pacingDeadline=Date.now()+2000;
  // Respect any provider-requested cooldown and the minimum spacing.
  for (;;) {
    const wait = Math.max(cooldownUntil - Date.now(), lastStart + MIN_INTERVAL_MS - Date.now());
    if (wait <= 0) break;
    if(Date.now()+wait>pacingDeadline) { releaseSlot(); throw new Error("Sending is temporarily busy. Please retry."); }
    await sleep(wait);
  }
  lastStart = Date.now();
}

function releaseSlot(): void {
  active = Math.max(0, active - 1);
  const next = waiters.shift();
  if (next) next();
}

function retryDelayMs(attempt: number, retryAfter: string | null): number {
  const parsed = retryAfter ? Number(retryAfter) : NaN;
  if (Number.isFinite(parsed) && parsed > 0) return Math.min(parsed * 1000, 10_000);
  const base = Math.min(300 * 2 ** attempt, 5_000);
  return base + Math.floor(Math.random() * 250);
}

async function telnyx<T = any>(path: string, opts: TelnyxOpts = {}): Promise<T> {
  const method = opts.method ?? "GET";
  let url = `${TELNYX_API}${path}`;
  if (opts.query) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(opts.query)) {
      if (v !== undefined && v !== null && v !== "") q.append(k, String(v));
    }
    const s = q.toString();
    if (s) url += (url.includes("?") ? "&" : "?") + s;
  }
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey(opts.connectionProfileId || opts.body?.messaging_profile_id || String(opts.query?.["filter[messaging_profile_id]"] ?? "") || path.match(/^\/messaging_profiles\/([^/?]+)/)?.[1])}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  // Writes are retried on 5xx/network failures. Without a stable request key a
  // request the provider already accepted (but whose response was lost) would
  // be replayed, sending the same text twice and billing twice. The key is
  // generated once per logical call and reused for every retry of that call.
  const isWrite = method !== "GET" && method !== "HEAD";
  if (isWrite) {
    // Telnyx only accepts letters, numbers, hyphen and underscore in this
    // header. Anything else (colons, plus signs from E.164 numbers, dots)
    // makes the provider reject the whole send with a 400.
    const rawKey = opts.idempotencyKey || crypto.randomUUID();
    headers["Idempotency-Key"] = rawKey.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 128);
  }
  const init: RequestInit = { method, headers };
  if (opts.body !== undefined) init.body = JSON.stringify(opts.body);

  let lastError: any = null;
  const attempts=opts.maxAttempts ?? MAX_ATTEMPTS;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    await acquireSlot();
    let res: Response;
    // Abort a call that stalls: an unbounded fetch used to hold its gate slot
    // forever and hang the whole invocation.
    const controller = new AbortController();
    const abortTimer = setTimeout(() => controller.abort(), opts.timeoutMs ?? REQUEST_TIMEOUT_MS);
    try {
      res = await fetch(url, { ...init, signal: controller.signal });
    } catch (e) {
      clearTimeout(abortTimer);
      releaseSlot();
      lastError = e;
      if (attempt + 1 >= attempts) break;
      await sleep(retryDelayMs(attempt, null));
      continue;
    }
    const retryAfter = res.headers.get("retry-after");

    let text = "";
    try {
      text = await res.text();
    } catch (e) {
      clearTimeout(abortTimer);
      releaseSlot();
      lastError = e;
      if (attempt + 1 >= attempts) break;
      await sleep(retryDelayMs(attempt, null));
      continue;
    }
    clearTimeout(abortTimer);
    releaseSlot();

    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    if (res.ok) return json as T;

    const first = json?.errors?.[0];
    const rawDetail = String(first?.detail || first?.title || json?.error || text.slice(0, 300));
    // Error text can reach tenants (campaign failure reasons, test sends, API).
    // Never name the upstream provider; platform-side account/funding problems
    // become a neutral "contact support" message.
    const platformSide =
      res.status === 401 || res.status === 402 ||
      /balance|insufficient|fund|payment|account (is )?(disabled|suspended)|unauthori[sz]ed|api key/i.test(rawDetail);
    const detail = platformSide
      ? "Sending is temporarily unavailable. Please contact support."
      : rawDetail.replace(/telnyx/gi, "carrier");
    const err = new Error(platformSide ? detail : `Carrier ${res.status}: ${detail}`);
    (err as any).providerDetail = rawDetail;
    (err as any).telnyxStatus = res.status;
    (err as any).telnyxCode = first?.code ?? null;
    (err as any).telnyxResponse = json;
    lastError = err;

    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt + 1 >= attempts) throw err;

    const delay = retryDelayMs(attempt, retryAfter);
    if (res.status === 429) {
      // Hold every caller back, not only this one.
      cooldownUntil = Math.max(cooldownUntil, Date.now() + delay);
    }
    await sleep(delay);
  }
  throw lastError ?? new Error("Telnyx request failed");
}


// ============ Messaging Profiles (per-tenant isolation) ============

export type MessagingProfile = { id: string; name: string; enabled: boolean; webhook_url?: string | null };

// Broad set of ISO-2 country codes we allow tenants to send SMS to. Telnyx
// requires whitelisted_destinations to be non-empty or it rejects sends with
// "Messaging profile is missing whitelisted destinations".
export const DEFAULT_WHITELISTED_DESTINATIONS = [
  // GG/JE/IM are Crown Dependencies that share the +44 prefix with GB; without
  // them Telnyx rejects those destinations with code 40309.
  "US","CA","GB","GG","JE","IM","IE","AU","NZ","DE","FR","ES","IT","PT","NL","BE","LU","CH","AT",
  "DK","SE","NO","FI","IS","PL","CZ","SK","HU","RO","BG","GR","HR","SI","EE","LV","LT",
  "MT","CY","TR","UA","RU","IL","AE","SA","QA","KW","BH","OM","JO","LB","EG",
  "ZA","NG","KE","GH","UG","TZ","RW","CI","SN","CM","MA","DZ","TN","ET",
  "IN","PK","BD","LK","NP","MY","SG","TH","VN","ID","PH","JP","KR","HK","TW",
  "MX","BR","AR","CL","CO","PE","VE","EC","UY","PY","BO","CR","GT","PA","DO","PR",
];

// Countries where unregistered alphanumeric sender IDs are NOT delivered by
// carriers (Telnyx returns 400 "sender not registered"). Sending to these
// requires a pre-registered sender ID / short code / long code with the local
// operator — we cannot ship an alpha SID out of the box. We still allow the
// country in the whitelist so registered senders / long codes work later, but
// we won't mark an auto-created alpha SID as `verified` for these.
export const ALPHA_SENDER_REQUIRES_REGISTRATION = new Set([
  // AU and FR need sender-ID pre-registration on Telnyx (Telnyx country
  // guidance); everything else here is per local-operator rules.
  "AU","FR","US","CA","NG","IN","CN","SA","AE","QA","KW","BH","OM","EG","TR",
  "PH","VN","TH","ID","MY","BD","PK","LK","MA","DZ","TN",
  "JO","LB","IL","ZA","KE","GH",
]);

export function isValidTelnyxUuid(id: string | null | undefined): id is string {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export async function createMessagingProfile(name: string): Promise<MessagingProfile> {
  const res = await telnyx<{ data: MessagingProfile }>("/messaging_profiles", {
    method: "POST",
    body: {
      name: name.slice(0, 128),
      enabled: true,
      webhook_url: statusWebhookUrl(),
      webhook_failover_url: statusWebhookFailoverUrl(),
      webhook_api_version: "2",
      whitelisted_destinations: DEFAULT_WHITELISTED_DESTINATIONS,
    },
  });
  return res.data;
}

export async function updateMessagingProfileWhitelist(id: string, countries: string[] = DEFAULT_WHITELISTED_DESTINATIONS): Promise<void> {
  await telnyx(`/messaging_profiles/${id}`, {
    method: "PATCH",
    body: {
      whitelisted_destinations: countries,
      webhook_url: statusWebhookUrl(),
      webhook_failover_url: statusWebhookFailoverUrl(),
      webhook_api_version: "2",
    },
  });
}

export async function getMessagingProfile(id: string): Promise<MessagingProfile | null> {
  if (!isValidTelnyxUuid(id)) return null;
  try {
    const res = await telnyx<{ data: MessagingProfile }>(`/messaging_profiles/${id}`);
    return res.data;
  } catch (e: any) {
    if (e.telnyxStatus === 404) return null;
    throw e;
  }
}

// ============ Numbers ============

export type AvailableNumber = {
  phone_number: string;
  region_information?: Array<{ region_type: string; region_name: string }>;
  cost_information?: { upfront_cost: string; monthly_cost: string; currency: string };
  best_effort?: boolean;
  features?: Array<{ name: string }>;
  vanity_format?: string | null;
};

export async function searchAvailableNumbers(opts: {
  country: string;
  numberType?: "local" | "toll-free" | "mobile" | "national";
  areaCode?: string;
  limit?: number;
}): Promise<AvailableNumber[]> {
  const q: Record<string, string | number> = {
    "filter[country_code]": opts.country.toUpperCase(),
    "filter[features][]": "sms",
    "filter[best_effort]": "true",
    "filter[limit]": Math.min(opts.limit ?? 20, 50),
  };
  if (opts.numberType) q["filter[phone_number_type]"] = opts.numberType;
  if (opts.areaCode) q["filter[national_destination_code]"] = opts.areaCode;
  const res = await telnyx<{ data: AvailableNumber[] }>("/available_phone_numbers", { query: q });
  return res.data ?? [];
}

export type OrderedNumber = {
  id: string;
  phone_number: string;
  status: string;
};
export type NumberOrder = {
  id: string;
  status: string;
  phone_numbers: OrderedNumber[];
};

export async function orderNumber(opts: {
  phoneNumber: string;
  messagingProfileId: string;
}): Promise<NumberOrder> {
  const res = await telnyx<{ data: NumberOrder }>("/number_orders", {
    method: "POST",
    // Retrying a lost response must not buy the same number twice.
    idempotencyKey: `order-${opts.phoneNumber}-${opts.messagingProfileId}`,
    body: {
      phone_numbers: [{ phone_number: opts.phoneNumber }],
      messaging_profile_id: opts.messagingProfileId,
    },
  });
  return res.data;
}

export async function getPhoneNumberByE164(phone: string): Promise<{ id: string; phone_number: string; messaging_profile_id: string | null } | null> {
  const normalized = phone.trim();

  const messaging = await telnyx<{ data: Array<{ id: string; phone_number: string; messaging_profile_id: string | null }> }>(
    "/phone_numbers/messaging",
    { query: { "filter[phone_number]": normalized } },
  );
  if (messaging.data?.[0]) return messaging.data[0];

  const res = await telnyx<{ data: Array<{ id: string; phone_number: string; messaging_profile_id: string | null }> }>(
    "/phone_numbers",
    { query: { "filter[phone_number]": normalized } },
  );
  return res.data?.[0] ?? null;
}

/**
 * List every toll-free number on the Telnyx account that is currently
 * assigned to a Messaging Profile (i.e. carrier-verified and ready to send).
 * Paginated internally; caps at ~2000 rows to be safe.
 */
const NANP_TOLLFREE_PREFIXES = ["800", "833", "844", "855", "866", "877", "888"];

/** True for +1 toll-free ranges (800/833/844/855/866/877/888). */
export function isNanpTollfree(phone: string): boolean {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length !== 11 || !digits.startsWith("1")) return false;
  return NANP_TOLLFREE_PREFIXES.includes(digits.slice(1, 4));
}

export async function listAccountNumbersByType(

  phoneNumberType: "toll-free" | "local" | "mobile" | "national",
): Promise<
  Array<{ id: string; phone_number: string; messaging_profile_id: string | null; country_code: string | null }>
> {
  const out: Array<{ id: string; phone_number: string; messaging_profile_id: string | null; country_code: string | null }> = [];
  let page = 1;
  const pageSize = 250;
  for (let i = 0; i < 8; i++) {
    const res = await telnyx<{
      data: Array<{ id: string; phone_number: string; messaging_profile_id: string | null; country_code?: string | null; phone_number_type?: string }>;
      meta?: { total_pages?: number; page_number?: number };
    }>("/phone_numbers", {
      query: {
        "filter[phone_number_type]": phoneNumberType,
        "page[number]": page,
        "page[size]": pageSize,
      },
    });
    for (const r of res.data ?? []) {
      // Some carrier accounts ignore the type filter, so double-check the type
      // that came back and (for local) exclude North-American toll-free ranges.
      const type = (r.phone_number_type ?? "").toLowerCase();
      if (type && type.replace(/_/g, "-") !== phoneNumberType) continue;
      if (phoneNumberType === "local" && isNanpTollfree(r.phone_number)) continue;
      out.push({
        id: r.id,
        phone_number: r.phone_number,
        messaging_profile_id: r.messaging_profile_id ?? null,
        country_code: r.country_code ?? null,
      });
    }

    const total = res.meta?.total_pages ?? 1;
    if (page >= total) break;
    page += 1;
  }
  return out;
}

export async function listAccountTollfreeNumbers() {
  return listAccountNumbersByType("toll-free");
}

/** Local (10DLC-capable) numbers on the Telnyx account. */
export async function listAccountLocalNumbers() {
  return listAccountNumbersByType("local");
}


type VerifiedTollfreeRecord = {
  id?: string;
  status?: string | null;
  verificationStatus?: string | null;
  verification_status?: string | null;
  phoneNumbers?: Array<{ phoneNumber?: string | null; phone_number?: string | null }>;
  phone_numbers?: Array<{ phoneNumber?: string | null; phone_number?: string | null }>;
  phoneNumber?: string | null;
  phone_number?: string | null;
};

function normalizeE164(phone: unknown): string | null {
  if (typeof phone !== "string") return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;
  return trimmed.startsWith("+") ? `+${trimmed.replace(/\D/g, "")}` : `+${trimmed.replace(/\D/g, "")}`;
}

function verificationRecordStatus(record: VerifiedTollfreeRecord): string {
  return (record.verificationStatus ?? record.verification_status ?? record.status ?? "").toLowerCase().trim();
}

function extractVerificationRecords(response: any): VerifiedTollfreeRecord[] {
  if (Array.isArray(response?.records)) return response.records;
  if (Array.isArray(response?.data?.records)) return response.data.records;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response)) return response;
  return [];
}

function extractVerifiedPhones(record: VerifiedTollfreeRecord): string[] {
  const phones = new Set<string>();
  const phoneList = record.phoneNumbers ?? record.phone_numbers ?? [];
  for (const item of phoneList) {
    const normalized = normalizeE164(item?.phoneNumber ?? item?.phone_number);
    if (normalized) phones.add(normalized);
  }
  const direct = normalizeE164(record.phoneNumber ?? record.phone_number);
  if (direct) phones.add(direct);
  return Array.from(phones);
}

/**
 * List all toll-free numbers that have a "verified" Toll-Free Verification
 * request on the Telnyx account. Only these can legally send SMS to US/CA.
 * Returns a Set of E.164 phone numbers.
 */
export async function listVerifiedTollfreeNumbers(): Promise<Set<string>> {
  const verified = new Set<string>();
  let page = 1;
  const pageSize = 250;
  for (let i = 0; i < 8; i++) {
    const res = await telnyx<any>("/messaging_tollfree/verification/requests", {
      query: {
        page,
        page_size: pageSize,
        status: "Verified",
      },
    });
    const records = extractVerificationRecords(res);
    for (const r of records) {
      const status = verificationRecordStatus(r);
      if (status && status !== "verified") continue;
      for (const phone of extractVerifiedPhones(r)) verified.add(phone);
    }

    const totalPages = res.meta?.total_pages ?? res.pagination?.total_pages;
    const totalRecords = typeof res.total_records === "number" ? res.total_records : undefined;
    const inferredTotalPages = totalRecords ? Math.ceil(totalRecords / pageSize) : undefined;
    const total = totalPages ?? inferredTotalPages ?? (records.length === pageSize ? page + 1 : page);
    if (page >= total || records.length === 0) break;
    page += 1;
  }
  return verified;
}

/** Reassign an already-owned number to a different Messaging Profile. */
export async function reassignNumberToProfile(opts: {
  phoneNumberId: string;
  messagingProfileId: string;
}): Promise<void> {
  await telnyx(`/phone_numbers/${opts.phoneNumberId}/messaging`, {
    method: "PATCH",
    body: { messaging_profile_id: opts.messagingProfileId },
  });
}

// ============ Messages ============

export type SendMessageResult = { id: string; to: Array<{ phone_number: string; status: string }>; parts?: number };

export async function sendMessage(opts: {
  accountId?: string;
  to: string;
  text: string;
  from?: string;
  messagingProfileId?: string;
  mediaUrls?: string[];
  webhookUrl?: string;
  /**
   * Pass the internal message row id. It keeps a retried send — inside this
   * call or on a later dispatcher attempt — from delivering the same text
   * twice and charging twice.
   */
  idempotencyKey?: string;
  boundedDispatch?: boolean;
  /**
   * The campaign template an admin approved after a content review. Only the
   * dispatcher sets it, from a server-owned approval of that exact message.
   */
  adminApprovedTemplate?: string;
}): Promise<SendMessageResult> {
  {
    // Last line of defence on EVERY send path: prohibited content never
    // reaches the carrier, and the workspace is suspended immediately.
    const { keywordScan, approvedTemplateCovers } = await import("./content-scanner");
    const scan = keywordScan(String(opts.text ?? ""));
    const approved = typeof opts.adminApprovedTemplate === "string"
      && approvedTemplateCovers(opts.adminApprovedTemplate, String(opts.text ?? ""));
    if (scan.confidence === "keyword" && !scan.allowed && !approved) {
      if (opts.accountId) {
        try {
          const { suspendTenantSending } = await import("./tenant-suspension.server");
          await suspendTenantSending({ tenantAccountId: opts.accountId, reason: `Auto-suspended at send: prohibited content (${scan.category}).`, suspendedBy: null });
        } catch (e) { console.error("[send] auto-suspend failed", e); }
      }
      throw new Error("Message blocked: prohibited content. Sending has been suspended for this business.");
    }
  }
  {
    const route = routeOutbound({ to: opts.to, from: opts.from, messagingProfileId: opts.messagingProfileId });
    if (!route.ok) throw new Error(route.error);
    opts = { ...opts, from: route.from, messagingProfileId: route.messagingProfileId };
  }
  if (usesSecondaryConnection(opts.messagingProfileId)) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: hold } = await supabaseAdmin.from("platform_settings").select("value").eq("key", "carrier_secondary_messaging_hold_at").maybeSingle();
    if (hold?.value) throw new Error("Sending is temporarily unavailable. Please contact support.");
  }
  // The carrier rejects anything that is not a single E.164 number (error
  // 10002 "Invalid destination number"). Fail fast locally so every send
  // path — campaigns, inbox replies, flows — flags the bad contact instead
  // of burning a carrier call that can never succeed.
  const to = String(opts.to ?? "").trim();
  if (opts.accountId) {
    const { assertNotSuppressed } = await import("./suppression.server");
    await assertNotSuppressed(opts.accountId, to);
  }
  if (!/^\+[1-9]\d{7,14}$/.test(to)) {
    throw new Error(`Invalid destination number: "${opts.to}" is not a valid international (E.164) number`);
  }
  // US/Canada numbers must be +1 NXX NXX XXXX (area code and exchange start 2-9);
  // anything else is refused by the carrier (21211) and hurts sending health.
  if (to.startsWith("+1") && !/^\+1[2-9]\d{2}[2-9]\d{6}$/.test(to)) {
    throw new Error(`Invalid destination number: "${opts.to}" is not a valid US/Canada number`);
  }
  // International SMS uses Infobip after the same business safeguards.
  // Business's own dedicated toll-free line goes first for US/Canada text.
  if (opts.accountId) {
    // Unpaid monthly number fee: the business sends nothing, to any country.
    // Backstop only — campaigns, tests and automations refuse earlier — so a
    // failed lookup here does not fail a paid-up business's messages.
    const { overdueLineFeeCached } = await import("./twilio-line-fees.server");
    if (await overdueLineFeeCached(opts.accountId).catch(() => null)) {
      const { LINE_FEE_BLOCK_MESSAGE } = await import("./twilio-lines-rules");
      const unpaid: any = new Error(LINE_FEE_BLOCK_MESSAGE);
      unpaid.telnyxCode = "XLV_NUMBER_FEE";
      throw unpaid;
    }
  }
  // UK texts for the one owner-chosen business ride its own separate UK
  // sub-account on the funded USA carrier account, under its sender name. No
  // fallback to another route: a refusal or timeout is never sent twice.
  {
    const { isUkSms, ukSenderName, UK_SENDER_NAME_MESSAGE, UK_ROUTE_UNAVAILABLE_MESSAGE } = await import("./uk-route");
    if (opts.accountId && isUkSms(to, Boolean(opts.mediaUrls?.length))) {
      const { hasUkRoute } = await import("./uk-route.server");
      if (await hasUkRoute(opts.accountId)) {
        const name = ukSenderName(opts.from);
        if (!name) throw new Error(UK_SENDER_NAME_MESSAGE);
        const { sendViaLine } = await import("./twilio-lines.server");
        const { ukLineFor } = await import("./uk-subaccount.server");
        const line = await ukLineFor(opts.accountId);
        if (!line) throw new Error(UK_ROUTE_UNAVAILABLE_MESSAGE);
        try {
          const r = await sendViaLine({ ...line, from: name }, { to, text: opts.text, timeoutMs: opts.boundedDispatch ? 6000 : 10000 });
          return { id: r.id, parts: r.parts, to: [{ phone_number: to, status: "queued" }] };
        } catch (e: any) {
          if (Number(e?.lineStatus) === 429 || Number(e?.lineCode) === 20429) {
            const busy: any = new Error(`429 rate limit: ${e?.message ?? "sender busy"}`);
            busy.telnyxCode = "10011";
            throw busy;
          }
          if (e?.lineCode) e.telnyxCode = `TW${e.lineCode}`;
          const { isCarrierFundsError } = await import("./carrier-funds-guard");
          if (isCarrierFundsError(e?.telnyxCode)) e.message = "Sending is temporarily unavailable. Please try again shortly.";
          else if (typeof e?.message === "string") e.message = e.message.replace(/^Dedicated number refused/, "The network refused");
          throw e;
        }
      }
    }
  }
  const { isInfobipDestination } = await import("./infobip-routing");
  if (isInfobipDestination(to, { hasMedia: Boolean(opts.mediaUrls?.length) })) {
    // Restricted countries are refused before the carrier is called; a paid-up
    // two-way number replaces the sender name so customers can reply.
    const { intlSendPlan } = await import("./intl-numbers.server");
    const plan = await intlSendPlan(opts.accountId, to, opts.from);
    if (plan.restricted) {
      const { RESTRICTED_COUNTRY_MESSAGE } = await import("./intl-numbers-rules");
      const blocked: any = new Error(RESTRICTED_COUNTRY_MESSAGE);
      blocked.telnyxCode = "XLV_COUNTRY_RESTRICTED";
      throw blocked;
    }
    if (plan.unpaid) {
      const unpaid: any = new Error("The monthly fee for your two-way number is unpaid. Add credit to send from it again.");
      unpaid.telnyxCode = "XLV_NUMBER_FEE";
      throw unpaid;
    }
    const intlFrom = plan.from ?? opts.from;
    if (!intlFrom) throw new Error("No international sender is set up for this business.");
    const { sendViaInfobip } = await import("./infobip.server");
    const r = await sendViaInfobip({ to, text: opts.text, senderId: intlFrom,
      messageId: opts.idempotencyKey, timeoutMs: opts.boundedDispatch ? 6000 : 10000 });
    return { id: r.id, parts: r.parts, to: [{ phone_number: to, status: "queued" }] };
  }
  if (opts.accountId) {
    const { ownLineApplies, fallBackFromOwnLine } = await import("./twilio-lines-rules");
    if (ownLineApplies(to, Boolean(opts.mediaUrls?.length))) {
      const { activeLineFor, sendViaLine } = await import("./twilio-lines.server");
      const line = await activeLineFor(opts.accountId).catch(() => null);
      if (line) {
        try {
          const r = await sendViaLine(line, { to, text: opts.text, mediaUrls: opts.mediaUrls, timeoutMs: opts.boundedDispatch ? 6000 : 10000 });
          return { id: r.id, parts: r.parts, to: [{ phone_number: to, status: "queued" }] };
        } catch (e: any) {
          // Line busy / rate limited: requeue (dispatcher treats "429" as transient).
          if (Number(e?.lineStatus) === 429 || Number(e?.lineCode) === 20429) {
            const busy: any = new Error(`429 rate limit: ${e?.message ?? "dedicated number busy"}`);
            busy.telnyxCode = "10011";
            throw busy;
          }
          // The shared route cannot send from the business's own number, so
          // falling back with that sender only produces "Invalid source number".
          if (!fallBackFromOwnLine(e) || (opts.from && opts.from === line.from)) {
            if (e?.lineCode) e.telnyxCode = `TW${e.lineCode}`;
            const { isCarrierFundsError } = await import("./carrier-funds-guard");
            if (isCarrierFundsError(e?.telnyxCode)) e.message = "Sending is temporarily unavailable. Please try again shortly.";
            throw e;
          }
          console.error("[send] own line refused, using shared route", e?.lineStatus, e?.lineCode);
        }
      }
    }
  }
  // Non-US/CA destinations send from the business's own sub-account on the
  // separate international carrier account (owner decision 2026-11-11).
  if (opts.accountId && !isNanpNumber(to)) {
    if (!opts.from) throw new Error("No international sender is set up for this business.");
    const { sendViaIntl } = await import("./intl-subaccounts.server");
    const r = await sendViaIntl(opts.accountId, { to, from: opts.from, text: opts.text, mediaUrls: opts.mediaUrls, timeoutMs: opts.boundedDispatch ? 6000 : 10000 });
    return { id: r.id, parts: r.parts, to: [{ phone_number: to, status: "queued" }] };
  }
  const body: any = {
    to,
    text: opts.text,
    webhook_url: opts.webhookUrl ?? statusWebhookUrl(),
    use_profile_webhooks: false,
  };
  if (opts.from) body.from = opts.from;
  if (opts.messagingProfileId) body.messaging_profile_id = opts.messagingProfileId;
  if (opts.mediaUrls && opts.mediaUrls.length) body.media_urls = opts.mediaUrls;
  try {
    const res = await telnyx<{ data: SendMessageResult }>("/messages", {
      method: "POST",
      body,
      idempotencyKey: opts.idempotencyKey,
      ...(opts.boundedDispatch ? {maxAttempts:1,timeoutMs:6000}:{}),
    });
    return res.data;
  } catch (e: any) {
    // US/Canada backup route: only for explicit primary-side non-acceptance,
    // never for timeouts or carrier refusals (duplicate / pointless resend).
    const { shouldUseBackup } = await import("./twilio-backup-routing");
    const { twilioBackupState, sendViaTwilio } = await import("./twilio-backup.server");
    const state = await twilioBackupState().catch(() => ({ enabled: false, from: null }));
    if (state.from && shouldUseBackup({ to, hasMedia: Boolean(opts.mediaUrls?.length), enabled: state.enabled, primaryStatus: e?.telnyxStatus, primaryDetail: e?.providerDetail })) {
      const r = await sendViaTwilio({ to, text: opts.text, from: state.from, timeoutMs: opts.boundedDispatch ? 6000 : 10000 });
      return { id: r.id, parts: r.parts, to: [{ phone_number: to, status: "queued" }] };
    }
    throw e;
  }
}

// ============ Alphanumeric Sender IDs ============

export type AlphaSenderId = {
  id: string;
  alphanumeric_sender_id: string;
  iso_country_code: string;
  status?: string;
};

/**
 * Register an alphanumeric sender ID on a messaging profile. For countries
 * that require pre-registration (NG, IN, UAE, etc.) this creates the request
 * with Telnyx — carrier-side approval still happens out of band but we do NOT
 * send the user to the Telnyx portal.
 */
export async function createAlphanumericSenderId(opts: {
  messagingProfileId: string;
  senderId: string;
  isoCountryCode: string;
}): Promise<AlphaSenderId> {
  try {
    const existing = await telnyx<{ data: AlphaSenderId[] }>("/alphanumeric_sender_ids", {
      query: { "filter[messaging_profile_id]": opts.messagingProfileId, "page[size]": 100 },
    });
    const match = (existing.data ?? []).find(
      (item) => item.alphanumeric_sender_id?.toUpperCase() === opts.senderId.toUpperCase(),
    );
    if (match) return match;
  } catch {
    // Non-fatal; the create call below will surface the provider error if needed.
  }

  const res = await telnyx<{ data: AlphaSenderId }>("/alphanumeric_sender_ids", {
    method: "POST",
    body: {
      alphanumeric_sender_id: opts.senderId,
      messaging_profile_id: opts.messagingProfileId,
    },
  });
  return res.data;
}

export async function getMessage(id: string, boundedDispatch=false): Promise<any> {
  {
    const { isInfobipMessageId } = await import("./infobip-routing");
    if (isInfobipMessageId(id)) {
      const { getInfobipReceipt } = await import("./infobip.server");
      return await getInfobipReceipt(id, boundedDispatch);
    }
    // UK-route messages get receipts by webhook only; never look them up here.
    const { isSinchMessageId } = await import("./sinch-routing");
    if (isSinchMessageId(id)) throw new Error("Delivery receipt pending from the UK route.");
    const { isTwilioMessageId } = await import("./twilio-backup-routing");
    if (isTwilioMessageId(id)) throw new Error("Delivery receipt pending from the backup route.");
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: message, error } = await supabaseAdmin.from("messages").select("sent_at,phone_e164,campaigns!inner(account_id)").eq("provider_message_id", id).abortSignal(AbortSignal.timeout(2000)).maybeSingle();
  if (error || !message) throw new Error("Delivery connection could not be resolved. Please retry.");
  const sentAt = Date.parse(message?.sent_at ?? "");
  // Workspace identity and current profile are not evidence of the connection
  // used for a historical send. Only the recorded failover window is reliable.
  const secondary = sentDuringFailover(sentAt, (message as any)?.phone_e164);
  // Account settings can change after a send. A 404 is the only safe signal
  // to try the other server-owned connection; never replay a POST or mask 401.
  const profiles = secondary ? [SECONDARY_PROFILE_ID, undefined] : [undefined, SECONDARY_PROFILE_ID];
  for (let i = 0; i < profiles.length; i++) {
    if (profiles[i] === SECONDARY_PROFILE_ID && !process.env.TELNYX_SECONDARY_INACTIVE_API_KEY) continue;
    try {
      const res = await telnyx<{ data: any }>(`/messages/${encodeURIComponent(id)}`, {
        connectionProfileId: profiles[i], ...(boundedDispatch ? { maxAttempts: 1, timeoutMs: 2500 } : {}),
      });
      if (res.data?.id !== id) throw new Error("Delivery receipt did not match the requested message.");
      return res.data;
    } catch (error: any) {
      if (error?.telnyxStatus !== 404) throw error;
    }
  }
  // International-route messages are not on either primary connection; the
  // international route owns their receipts. Lookup only — never a resend.
  {
    const { infobipConfigured, getInfobipReceipt } = await import("./infobip.server");
    if (infobipConfigured()) {
      const receipt = await getInfobipReceipt(id, boundedDispatch);
      if (receipt) return receipt;
    }
  }
  throw new Error("Delivery receipt is not available on the configured connections.");
}

/** Fetch recent inbound webhook payloads for replay after a failed delivery. */
export async function listRecentInboundWebhookPayloads(limit = 100): Promise<any[]> {
  const safeLimit = Math.max(1, Math.min(250, Math.floor(limit)));
  const res = await telnyx<{ data: any[] }>("/webhook_deliveries", {
    query: {
      "page[size]": safeLimit,
    },
  });
  return (Array.isArray(res.data) ? res.data : [])
    .map((delivery) => delivery?.webhook)
    .filter((webhook) => webhook?.event_type === "message.received" && webhook?.payload?.id);
}

// ============ Balance ============

export async function getBalance(): Promise<{ balance: number; currency: string; ok: boolean; error?: string }> {
  try {
    const res = await telnyx<{ data: { balance: string; currency: string; credit_limit?: string; available_credit?: string } }>("/balance");
    return { balance: Number(res.data.balance ?? res.data.available_credit ?? 0), currency: res.data.currency || "USD", ok: true };
  } catch (e: any) {
    return { balance: 0, currency: "USD", ok: false, error: e?.message ?? String(e) };
  }
}

/** Full balance record, including credit limit and available credit. */
export async function getBalanceDetails(): Promise<{
  ok: boolean;
  balance: number;
  currency: string;
  credit_limit: number | null;
  available_credit: number | null;
  pending: number | null;
  error?: string;
}> {
  try {
    const res = await telnyx<{
      data: {
        balance: string;
        currency: string;
        credit_limit?: string;
        available_credit?: string;
        pending_hold?: string;
      };
    }>("/balance");
    const num = (v: unknown) => (v === undefined || v === null || v === "" ? null : Number(v));
    return {
      ok: true,
      balance: Number(res.data.balance ?? 0),
      currency: res.data.currency || "USD",
      credit_limit: num(res.data.credit_limit),
      available_credit: num(res.data.available_credit),
      pending: num(res.data.pending_hold),
    };
  } catch (e: any) {
    return {
      ok: false,
      balance: 0,
      currency: "USD",
      credit_limit: null,
      available_credit: null,
      pending: null,
      error: e?.message ?? String(e),
    };
  }
}

// ============ Funding (automatic top-ups) ============

export type AutoRechargePrefs = {
  enabled: boolean;
  threshold_amount: string | null;
  recharge_amount: string | null;
  invoice_enabled: boolean;
  preference: string | null;
};

function normalisePrefs(data: any): AutoRechargePrefs {
  return {
    enabled: Boolean(data?.enabled),
    threshold_amount: data?.threshold_amount ?? null,
    recharge_amount: data?.recharge_amount ?? null,
    invoice_enabled: Boolean(data?.invoice_enabled),
    preference: data?.preference ?? null,
  };
}

/** Current automatic top-up preferences on the carrier account. */
export async function getAutoRechargePrefs(): Promise<
  { ok: true; prefs: AutoRechargePrefs } | { ok: false; error: string }
> {
  try {
    const res = await telnyx<{ data: any }>("/payment/auto_recharge_prefs");
    return { ok: true, prefs: normalisePrefs(res?.data) };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e) };
  }
}

/**
 * Update automatic top-ups. The carrier charges the payment method already
 * stored on the carrier account — we never handle card details here.
 */
export async function updateAutoRechargePrefs(input: {
  enabled: boolean;
  thresholdAmount: number;
  rechargeAmount: number;
  invoiceEnabled?: boolean;
  preference?: string | null;
}): Promise<{ ok: true; prefs: AutoRechargePrefs } | { ok: false; error: string }> {
  try {
    const body: Record<string, unknown> = {
      enabled: input.enabled,
      threshold_amount: input.thresholdAmount.toFixed(2),
      recharge_amount: input.rechargeAmount.toFixed(2),
    };
    if (input.invoiceEnabled !== undefined) body.invoice_enabled = input.invoiceEnabled;
    if (input.preference) body.preference = input.preference;
    const res = await telnyx<{ data: any }>("/payment/auto_recharge_prefs", {
      method: "PATCH",
      body,
    });
    return { ok: true, prefs: normalisePrefs(res?.data) };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e) };
  }
}

// ============ Status mapping ============

/**
 * Map a Telnyx delivery status (from webhook payload or Get Message API)
 * to our internal enum. Internal enum is unchanged.
 */
export function mapTelnyxStatus(raw: string | undefined | null): "queued" | "sending" | "sent" | "delivered" | "delivery_unconfirmed" | "undelivered" | "failed" {
  const s = (raw ?? "").toLowerCase();
  if (s === "delivered") return "delivered";
  if (s === "sending_failed" || s === "sending failed") return "failed";
  if (s === "delivery_failed" || s === "delivery failed") return "undelivered";
  if (s === "delivery_unconfirmed" || s === "delivery unconfirmed") return "delivery_unconfirmed";
  if (s === "sent") return "sent";
  if (s === "sending") return "sending";
  if (s === "queued" || s === "pending" || s === "accepted") return "queued";
  return "sent";
}

// ============ Telnyx-specific error codes indicating prohibited content ============

export function isShaftLikeTelnyxError(code: string | number | null | undefined): boolean {
  if (!code) return false;
  const c = String(code);
  // 40010/40011 are content-filter signals. 40001 (landline/non-routable) and
  // 40012 (invalid number) are recipient-data errors and must not be treated as
  // tenant compliance violations.
  return ["40010", "40011"].includes(c);
}

// ============ Provisioning ensure-helper ============

/**
 * Ensure the given account has a Telnyx Messaging Profile. Idempotent.
 * Stores id in accounts.telnyx_messaging_profile_id.
 */
export async function ensureMessagingProfileForAccount(accountId: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: acct, error } = await supabaseAdmin
    .from("accounts")
    .select("id, legal_business_name, email, telnyx_messaging_profile_id, onboarding_status")
    .eq("id", accountId)
    .maybeSingle();
  if (error || !acct) throw new Error("Account not found");

  const candidate = acct.telnyx_messaging_profile_id ?? null;
  if (isValidTelnyxUuid(candidate)) {
    const p = await getMessagingProfile(candidate);
    if (p) {
      // Make sure existing profiles have whitelisted destinations set.
      try { await updateMessagingProfileWhitelist(candidate); } catch { /* non-fatal */ }
      return candidate;
    }
  }

  const name = (acct.legal_business_name || acct.email || `Tenant ${accountId.slice(0, 8)}`).slice(0, 120);
  const profile = await createMessagingProfile(`Xellvio · ${name}`);
  await supabaseAdmin
    .from("accounts")
    .update({
      telnyx_messaging_profile_id: profile.id,
      telnyx_messaging_profile_created_at: new Date().toISOString(),
      // Only a fresh signup drops to sender_pending. An established tenant
      // whose stored profile belonged to a previous sending account must
      // never be downgraded just because a new profile is provisioned here.
      ...(acct.onboarding_status && acct.onboarding_status !== "signup"
        ? {}
        : { onboarding_status: "sender_pending" }),
    })
    .eq("id", accountId);
  return profile.id;
}

// ============ Wrapped-call helper with tenant-aware logging ============

export async function safeTelnyxCall<T>(
  op: string,
  ctx: { userId?: string | null; messagingProfileId?: string | null },
  fn: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (e: any) {
    console.error(
      `[telnyx] ${op} failed`,
      JSON.stringify({
        userId: ctx.userId ?? null,
        messagingProfileId: ctx.messagingProfileId ?? null,
        status: e?.telnyxStatus ?? null,
        code: e?.telnyxCode ?? null,
        message: e?.message ?? String(e),
      }),
    );
    throw e;
  }
}

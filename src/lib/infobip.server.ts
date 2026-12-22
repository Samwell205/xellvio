// International SMS route outside USA/Canada, including UK. Used inside
// sendMessage: screening, charging and opt-out checks already ran upstream.
// Never mention the provider name in tenant-facing UI.
import { createHmac, timingSafeEqual } from "crypto";

let cachedBase: string | null = null;
// The address exactly as saved by the owner; the access key belongs to it.
let configuredBase: string | null = null;

export function infobipConfigured(): boolean {
  return Boolean(process.env.INFOBIP_API_KEY && process.env.INFOBIP_BASE_URL);
}

/** Webhook token derived from the stored API key, so no extra secret is needed. */
export function infobipWebhookToken(): string {
  return createHmac("sha256", String(process.env.INFOBIP_API_KEY ?? "")).update("xellvio-infobip-dlr-v1").digest("hex");
}

export function verifyInfobipWebhookToken(token: string | null | undefined): boolean {
  if (!token || !process.env.INFOBIP_API_KEY) return false;
  const a = Buffer.from(String(token));
  const b = Buffer.from(infobipWebhookToken());
  return a.length === b.length && timingSafeEqual(a, b);
}

export function infobipNotifyUrl(): string {
  const base = (process.env.PUBLIC_BASE_URL ?? "https://xellvio.com").replace(/\/$/, "").replace("https://www.xellvio.com", "https://xellvio.com");
  return `${base}/api/public/infobip/webhook?token=${infobipWebhookToken()}`;
}

/**
 * The stored base URL may redirect to the account's real API host. Resolve once
 * with an unauthenticated request so credentials never cross hosts, then cache.
 */
export function infobipInboundUrl(): string {
  return infobipNotifyUrl().replace("/api/public/infobip/webhook?", "/api/public/infobip/inbound?");
}

export async function infobipApiBase(): Promise<string> {
  return apiBase();
}

async function apiBase(): Promise<string> {
  if (cachedBase) return cachedBase;
  let raw = String(process.env.INFOBIP_BASE_URL ?? "").trim().replace(/\/+$/, "");
  // Accept a bare host (e.g. "xxxx.api.infobip.com") as saved in the dashboard.
  if (raw && !/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  raw = raw.replace(/^http:\/\//i, "https://");
  const validBase = (value: string) => {
    const url = new URL(value);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".api.infobip.com") || url.username || url.password || (url.port && url.port !== "443")) {
      throw new Error("International sending route is not configured.");
    }
    return url.origin;
  };
  raw = validBase(raw);
  cachedBase = raw;
  configuredBase = raw;
  try {
    const res = await fetch(raw, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (loc) {
        const u = new URL(loc, raw);
        cachedBase = validBase(u.href);
      }
    }
  } catch {
    // Keep the raw base; the send call will surface a real error if any.
  }
  return cachedBase;
}

export async function sendViaInfobip(opts: {
  to: string;
  text: string;
  senderId?: string;
  callbackData?: string;
  timeoutMs?: number;
  messageId?: string;
}): Promise<{ id: string; parts: number }> {
  if (!infobipConfigured()) throw new Error("International sending route is not configured.");
  const id = `xlv-ib-${opts.messageId ?? crypto.randomUUID()}`;
  const base = await apiBase();
  const message: any = {
    destinations: [{ to: String(opts.to).replace(/^\+/, ""), messageId: id }],
    text: opts.text,
    notifyUrl: infobipNotifyUrl(),
    notifyContentType: "application/json",
  };
  // A two-way number is sent as digits; a sender name is sent as typed.
  if (opts.senderId) message.from = /^\+\d{7,15}$/.test(opts.senderId) ? opts.senderId.slice(1) : opts.senderId;
  if (opts.callbackData) message.callbackData = opts.callbackData;
  const post = (host: string) => fetch(`${host}/sms/2/text/advanced`, {
    method: "POST",
    headers: { Authorization: `App ${String(process.env.INFOBIP_API_KEY ?? "").trim()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [message] }),
    redirect: "manual",
    signal: AbortSignal.timeout(opts.timeoutMs ?? 10000),
  });
  let res = await post(base);
  // A sign-in refusal means nothing was sent. When the address was swapped for
  // a redirect target, the key belongs to the saved address: use that instead.
  if (res.status === 401 && configuredBase && configuredBase !== base) {
    console.error("[infobip] sign-in refused on redirected address; using the saved address", new URL(base).hostname);
    cachedBase = configuredBase;
    res = await post(configuredBase);
  }
  const j: any = await res.json().catch(() => ({}));
  const m = Array.isArray(j?.messages) ? j.messages[0] : null;
  const group = String(m?.status?.groupName ?? "").toUpperCase();
  const refused = !res.ok || !m?.messageId || group === "REJECTED" || group === "UNDELIVERABLE";
  if (refused) {
    const detail = String(m?.status?.description ?? j?.requestError?.serviceException?.text ?? "").slice(0, 200);
    const usedHost = new URL(cachedBase ?? base).hostname;
    console.error("[infobip] send refused", res.status, m?.status?.id ?? j?.requestError?.serviceException?.messageId, detail,
      "host", usedHost.replace(/^[^.]+/, (x) => `${x.slice(0, 3)}…`), "redirected", Boolean(configuredBase && configuredBase !== base));
    const error: any = new Error("Message was not accepted for delivery. Please contact support.");
    error.telnyxCode = res.status === 429 ? "10011" : `IB_${m?.status?.id ?? res.status}`;
    throw error;
  }
  const { calculateSegments } = await import("./sms-segments");
  const parts = Number((calculateSegments(opts.text) as any).segments) || 1;
  return { id: m.messageId, parts };
}

/**
 * Receipt lookup for a single international-route message. Returns the primary
 * route's receipt shape, or null while no final receipt exists yet.
 */
export async function getInfobipReceipt(id: string, boundedDispatch = false): Promise<any | null> {
  const base = await apiBase();
  const res = await fetch(`${base}/sms/1/logs?messageId=${encodeURIComponent(id)}&limit=1`, {
    headers: { Authorization: `App ${process.env.INFOBIP_API_KEY}` },
    redirect: "manual",
    signal: AbortSignal.timeout(boundedDispatch ? 2500 : 8000),
  });
  if (!res.ok) throw new Error("Delivery receipt is not available on the configured connections.");
  const j: any = await res.json().catch(() => ({}));
  const row = Array.isArray(j?.results) ? j.results.find((r: any) => String(r?.messageId ?? "") === id) : null;
  if (!row) throw new Error("Delivery receipt is not available on the configured connections.");
  const { mapInfobipStatus } = await import("./infobip-routing");
  const mapped = mapInfobipStatus(row?.status?.groupName, row?.status?.name);
  if (mapped === "sent") return null;
  const errors = mapped === "delivery_failed"
    ? [{ code: row?.status?.id != null ? `IB_${row.status.id}` : "IB_FAILED", detail: String(row?.status?.description ?? "Recipient network did not deliver the message.") }]
    : [];
  return {
    id,
    status: mapped,
    to: [{ status: mapped, errors, delivered_at: row?.doneAt ?? null }],
    completed_at: row?.doneAt ?? null,
  };
}

/** Connection check: returns only status codes, never sends a message. */
export async function infobipSelfTest(): Promise<Record<string, number | string>> {
  const base = await apiBase();
  const out: Record<string, number | string> = {};
  const key = String(process.env.INFOBIP_API_KEY ?? "");
  const tryIt = async (name: string, init: RequestInit, path = "/account/1/balance") => {
    try {
      const r = await fetch(`${base}${path}`, { ...init, signal: AbortSignal.timeout(8000) });
      out[name] = r.status;
    } catch (e: any) { out[name] = `error:${String(e?.name ?? "x")}`; }
  };
  await tryIt("get", { headers: { Authorization: `App ${key}` } });
  await tryIt("get_manual", { headers: { Authorization: `App ${key}` }, redirect: "manual" });
  await tryIt("get_headers_obj", { headers: new Headers({ authorization: `App ${key}` }) });
  await tryIt("post_empty", { method: "POST", headers: { Authorization: `App ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ messages: [] }), redirect: "manual" }, "/sms/2/text/advanced");
  await tryIt("no_auth", {});
  try {
    const r = await fetch("https://httpbin.org/headers", { headers: { Authorization: "App dummy-value-not-a-key", "X-Probe": "1" }, signal: AbortSignal.timeout(8000) });
    const h: any = (await r.json().catch(() => ({})))?.headers ?? {};
    out["echo_auth_header_arrived"] = String(h.Authorization === "App dummy-value-not-a-key");
    out["echo_probe_arrived"] = String(h["X-Probe"] === "1");
  } catch (e: any) { out["echo"] = `error:${String(e?.name ?? "x")}`; }
  try {
    const r = await fetch("https://api.ipify.org", { signal: AbortSignal.timeout(8000) });
    out["egress_ip"] = (await r.text()).slice(0, 60);
  } catch (e: any) { out["egress_ip"] = `error:${String(e?.name ?? "x")}`; }
  return out;
}

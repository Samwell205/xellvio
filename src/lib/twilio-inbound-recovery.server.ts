// Lookup-only inbox recovery. Never replay consent changes or sending automations.
type InboxLine = { account_id: string; subaccount_sid: string; phone_number: string };
export type CarrierInbound = {
  sid?: string; account_sid?: string; direction?: string; status?: string;
  error_code?: number | null; from?: string; to?: string; body?: string;
  date_sent?: string | null; date_created?: string | null;
};
const API = "https://api.twilio.com";
const PHONE = /^\+[1-9][0-9]{6,14}$/;

/** Carrier records are trusted only after matching the line and actual outbound history. */
export async function restoreTwilioInboundMessages(db: any, line: InboxLine, messages: CarrierInbound[]) {
  const valid = messages.filter((m) =>
    m.sid && /^SM[a-f0-9]{32}$/i.test(m.sid) && m.account_sid === line.subaccount_sid &&
    m.direction === "inbound" && m.to === line.phone_number && PHONE.test(m.from ?? "") &&
    Boolean(m.body?.trim()) && (m.status === "received" || m.error_code === 11200) &&
    Number.isFinite(Date.parse(m.date_sent ?? m.date_created ?? "")),
  );
  if (!valid.length) return { restored: 0, unmatched: 0 };
  const { data: existing, error: existingError } = await db.from("sms_thread_messages")
    .select("provider_sid").in("provider_sid", valid.map((m) => m.sid));
  if (existingError) throw existingError;
  const known = new Set((existing ?? []).map((m: any) => m.provider_sid));
  const missing = valid.filter((m) => !known.has(m.sid));
  if (!missing.length) return { restored: 0, unmatched: 0 };
  const phones = [...new Set(missing.map((m) => m.from))];
  const { data: campaigns, error: campaignError } = await db.from("messages")
    .select("phone_e164,sent_at,campaigns!inner(account_id)")
    .eq("campaigns.account_id", line.account_id).eq("sender_used", line.phone_number)
    .in("phone_e164", phones).not("provider_message_id", "is", null)
    .not("sent_at", "is", null).order("sent_at", { ascending: false }).limit(2000);
  if (campaignError) throw campaignError;
  const { data: threads, error: threadError } = await db.from("sms_thread_messages")
    .select("phone_e164,created_at").eq("account_id", line.account_id)
    .eq("direction", "outbound").eq("from_number", line.phone_number)
    .not("provider_sid", "is", null).in("phone_e164", phones)
    .order("created_at", { ascending: false }).limit(2000);
  if (threadError) throw threadError;
  const evidence = [
    ...(campaigns ?? []).map((m: any) => ({ phone: m.phone_e164, at: Date.parse(m.sent_at) })),
    ...(threads ?? []).map((m: any) => ({ phone: m.phone_e164, at: Date.parse(m.created_at) })),
  ];
  const rows = missing.filter((m) => evidence.some((e) =>
    e.phone === m.from && e.at <= Date.parse(m.date_sent ?? m.date_created ?? ""),
  )).map((m) => ({
    account_id: line.account_id, phone_e164: m.from, body: m.body?.trim().slice(0, 1600),
    from_number: m.from, to_number: m.to, provider_sid: m.sid,
    created_at: new Date(m.date_sent ?? m.date_created ?? "").toISOString(),
  }));
  if (!rows.length) return { restored: 0, unmatched: missing.length };
  const { data: inserted, error } = await db.rpc("persist_inbound_sms", { _messages: rows });
  if (error) throw error;
  return { restored: inserted?.length ?? 0, unmatched: missing.length - rows.length };
}

type Cursor = { since: string; until: string; next: string | null };
function savedCursor(value: unknown): Cursor | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v['since'] !== "string" || typeof v['until'] !== "string" ||
    !Number.isFinite(Date.parse(v['since'])) || !Number.isFinite(Date.parse(v['until']))) return null;
  return { since: v['since'], until: v['until'], next: typeof v['next'] === "string" ? v['next'] : null };
}

/** One bounded history page; saved time windows/cursors prevent a busy inbox starving older replies. */
export async function recoverTwilioInboxForAccount(accountId: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: line, error: lineError } = await db.from("tenant_twilio_lines")
    .select("account_id,subaccount_sid,phone_number").eq("account_id", accountId)
    .neq("status", "released").maybeSingle();
  if (lineError) throw lineError;
  if (!line?.subaccount_sid || !line.phone_number) return { restored: 0, unmatched: 0, checked: 0 };
  const key = `inbound_recovery:${accountId}`;
  const { data: saved, error: savedError } = await db.from("platform_settings").select("value").eq("key", key).maybeSingle();
  if (savedError) throw savedError;
  const previous = savedCursor(saved?.value);
  const now = new Date().toISOString();
  const floor = Date.now() - 7 * 86_400_000;
  const cursor: Cursor = previous?.next ? previous : {
    since: new Date(Math.max(floor, previous ? Date.parse(previous.until) - 300_000 : floor)).toISOString(),
    until: now, next: null,
  };
  const path = `/2010-04-01/Accounts/${line.subaccount_sid}/Messages.json`;
  const url = cursor.next ? new URL(cursor.next, API) : new URL(path, API);
  if (url.origin !== API || url.pathname !== path) throw new Error("Invalid inbox recovery cursor");
  if (!cursor.next) {
    url.search = new URLSearchParams({ To: line.phone_number, "DateSent>": cursor.since, "DateSent<": cursor.until, PageSize: "100" }).toString();
  }
  const { lineTokenFor } = await import("./twilio-lines.server");
  const token = await lineTokenFor(line.subaccount_sid);
  if (!token) throw new Error("Incoming replies could not be refreshed. Please try again.");
  const response = await fetch(url, {
    headers: { Authorization: `Basic ${Buffer.from(`${line.subaccount_sid}:${token}`).toString("base64")}` },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) {
    const body = await response.text();
    console.error(`[inbox-recovery] history request failed [${response.status}]: ${body.slice(0, 500)}`);
    throw new Error(`Incoming replies could not be refreshed (${response.status}). Please try again.`);
  }
  const history = await response.json() as { messages?: CarrierInbound[]; next_page_uri?: string | null };
  const messages = Array.isArray(history.messages) ? history.messages.slice(0, 100) : [];
  const result = await restoreTwilioInboundMessages(db, { ...line, subaccount_sid: line.subaccount_sid, phone_number: line.phone_number }, messages);
  const { error } = await db.from("platform_settings").upsert({ key, value: { ...cursor, next: history.next_page_uri ?? null } }, { onConflict: "key" });
  if (error) throw error;
  return { ...result, checked: messages.length };
}

/** Reuse the existing receipt sweep: three businesses per run, with a rotating cursor. */
export async function recoverTwilioInboxes() {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: saved, error: savedError } = await db.from("platform_settings").select("value").eq("key", "inbound_sweep_account").maybeSingle();
  if (savedError) throw savedError;
  let query = db.from("tenant_twilio_lines").select("account_id").neq("status", "released")
    .not("phone_number", "is", null).not("subaccount_sid", "is", null).order("account_id").limit(3);
  if (typeof saved?.value === "string" && saved.value) query = query.gt("account_id", saved.value);
  const { data: lines, error } = await query;
  if (error) throw error;
  let restored = 0, errors = 0;
  for (const line of lines ?? []) {
    try { restored += (await recoverTwilioInboxForAccount(line.account_id)).restored; }
    catch (error) { errors++; console.error("[inbox-recovery] sweep failed", error); }
  }
  const { error: cursorError } = await db.from("platform_settings").upsert({ key: "inbound_sweep_account", value: lines?.length === 3 ? lines[2]?.account_id ?? "" : "" }, { onConflict: "key" });
  if (cursorError) throw cursorError;
  return { accounts: lines?.length ?? 0, restored, errors };
}
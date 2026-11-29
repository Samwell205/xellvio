import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resolveActingAccount, assertPermission } from "@/lib/acting-account.server";

/** Count inbound messages received after a given ISO timestamp (for unread badge). */
export const getInboxUnreadCount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ sinceIso: z.string().optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const acting = await resolveActingAccount(context.userId);
    if (!acting.permissions.inbox && !acting.isOwner) return { count: 0, lastAt: null as string | null };
    const { supabase } = context;
    const since = data.sinceIso ?? new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const { count, error: countError } = await supabase
      .from("sms_thread_messages")
      .select("id", { count: "exact", head: true })
      .eq("account_id", acting.accountId)
      .eq("direction", "inbound")
      .gt("created_at", since);
    if (countError) throw countError;
    const { data: latest } = await supabase
      .from("sms_thread_messages")
      .select("created_at")
      .eq("account_id", acting.accountId)
      .eq("direction", "inbound")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return { count: count ?? 0, lastAt: latest?.created_at ?? null };
  });

async function loadHidden(accountId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).from("inbox_hidden")
    .select("phone_e164,message_id,hidden_at").eq("account_id", accountId).limit(10000);
  if (error) throw error;
  const ids = new Set<string>();
  const phoneCut = new Map<string, number>();
  for (const r of (data ?? []) as any[]) {
    if (r.message_id) ids.add(r.message_id);
    else if (r.phone_e164) {
      const t = new Date(r.hidden_at).getTime();
      if (t > (phoneCut.get(r.phone_e164) ?? 0)) phoneCut.set(r.phone_e164, t);
    }
  }
  return (phone: string, id: string | null, at: string) =>
    (id != null && ids.has(id)) || new Date(at).getTime() <= (phoneCut.get(phone) ?? 0);
}

/** List distinct conversations (one per customer phone) with last message preview. */
export const syncInboxReplies = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const acting = await resolveActingAccount(context.userId);
    assertPermission(acting, "inbox");
    const { recoverTwilioInboxForAccount } = await import("./twilio-inbound-recovery.server");
    return recoverTwilioInboxForAccount(acting.accountId);
  });

export const listConversations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const acting = await resolveActingAccount(context.userId);
    assertPermission(acting, "inbox");
    const { supabase } = context;
    const accountId = acting.accountId;
    const { data: inbound, error: inboundError } = await supabase
      .from("sms_thread_messages")
      .select("id,phone_e164,body,created_at")
      .eq("account_id", accountId)
      .eq("direction", "inbound")
      .order("created_at", { ascending: false })
      .limit(1000);
    if (inboundError) throw inboundError;
    const phones = Array.from(new Set((inbound ?? []).map((r) => r.phone_e164)));
    if (phones.length === 0) return [];
    const { data: thread, error: threadError } = await supabase
      .from("sms_thread_messages")
      .select("phone_e164,direction,body,created_at")
      .eq("account_id", accountId).in("phone_e164", phones)
      .order("created_at", { ascending: false }).limit(2000);
    if (threadError) throw threadError;
    const { data: campaignMsgs, error: campaignError } = await supabase
      .from("messages")
      .select("phone_e164,rendered_body,created_at,campaigns!inner(account_id)")
      .eq("campaigns.account_id", accountId).in("phone_e164", phones)
      .order("created_at", { ascending: false }).limit(2000);
    if (campaignError) throw campaignError;
    const isHidden = await loadHidden(accountId);
    const map = new Map<string, { phone: string; lastBody: string; lastAt: string; lastDirection: "inbound" | "outbound"; lastInboundBody?: string; lastInboundAt?: string }>();
    for (const r of inbound ?? []) {
      if (isHidden(r.phone_e164, r.id, r.created_at) || map.has(r.phone_e164)) continue;
      map.set(r.phone_e164, { phone: r.phone_e164, lastBody: r.body, lastAt: r.created_at, lastDirection: "inbound", lastInboundBody: r.body, lastInboundAt: r.created_at });
    }
    for (const r of thread ?? []) {
      if (isHidden(r.phone_e164, null, r.created_at)) continue;
      const existing = map.get(r.phone_e164);
      if (!existing || new Date(r.created_at) > new Date(existing.lastAt)) {
        map.set(r.phone_e164, {
          ...existing,
          phone: r.phone_e164, lastBody: r.body, lastAt: r.created_at,
          lastDirection: r.direction as "inbound" | "outbound",
        });
      }
    }
    for (const r of (campaignMsgs ?? []) as any[]) {
      if (isHidden(r.phone_e164, null, r.created_at)) continue;
      const existing = map.get(r.phone_e164);
      if (!existing || new Date(r.created_at) > new Date(existing.lastAt)) {
        map.set(r.phone_e164, { ...existing, phone: r.phone_e164, lastBody: r.rendered_body, lastAt: r.created_at, lastDirection: "outbound" });
      }
    }
    return Array.from(map.values()).sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
  });

export const getConversation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ phone: z.string().min(3) }).parse(d))
  .handler(async ({ data, context }) => {
    const acting = await resolveActingAccount(context.userId);
    assertPermission(acting, "inbox");
    const { supabase } = context;
    const accountId = acting.accountId;
    const { data: thread, error: threadError } = await supabase
      .from("sms_thread_messages")
      .select("id,direction,body,from_number,to_number,created_at")
      .eq("account_id", accountId).eq("phone_e164", data.phone)
      .order("created_at", { ascending: true });
    if (threadError) throw threadError;
    const { data: campaignMsgs, error: campaignError } = await supabase
      .from("messages")
      .select("id,rendered_body,created_at,sent_at,status,country_code,force_sms,campaigns!inner(account_id,media_url)")
      .eq("campaigns.account_id", accountId).eq("phone_e164", data.phone)
      .order("created_at", { ascending: true });
    if (campaignError) throw campaignError;
    const merged = [
      ...(thread ?? []).map((m) => ({
        id: m.id, direction: m.direction as "inbound" | "outbound",
        body: m.body, created_at: m.created_at, status: null as string | null,
        mediaUrl: null as string | null,
        source: "thread" as const,
      })),
      ...((campaignMsgs ?? []) as any[]).map((m) => ({
        id: m.id, direction: "outbound" as const,
        body: m.rendered_body, created_at: m.sent_at ?? m.created_at,
        status: m.status as string | null,
        // Only show the picture when it was actually sent as MMS (US/CA, not forced SMS).
        mediaUrl: ["US", "CA"].includes(String(m.country_code ?? "").toUpperCase()) && !m.force_sms
          ? ((m.campaigns?.media_url as string | null) ?? null)
          : null,
        source: "campaign" as const,
      })),
    ].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const isHidden = await loadHidden(accountId);
    const visible = merged.filter((m) => !isHidden(data.phone, m.id, m.created_at));
    return { phone: data.phone, messages: visible };
  });

const DeleteInboxSchema = z.object({
  ids: z.array(z.string().uuid()).optional(),
  phones: z.array(z.string().regex(/^\+[1-9][0-9]{6,14}$/)).optional(),
}).refine((value) => (value.ids?.length ?? 0) > 0 || (value.phones?.length ?? 0) > 0, "Choose messages to delete");

export const deleteInboxMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => DeleteInboxSchema.parse(d))
  .handler(async ({ data, context }) => {
    const acting = await resolveActingAccount(context.userId);
    assertPermission(acting, "inbox");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = (supabaseAdmin as any)
      .from("sms_thread_messages")
      .delete()
      .eq("account_id", acting.accountId);
    if (data.ids?.length) query = query.in("id", data.ids);
    if (data.phones?.length) query = query.in("phone_e164", data.phones);
    const { error } = await query;
    if (error) throw error;
    // Campaign messages live elsewhere and can't be removed, so remember them as hidden.
    const marks = [
      ...(data.ids ?? []).map((id) => ({ account_id: acting.accountId, message_id: id })),
      ...(data.phones ?? []).map((p) => ({ account_id: acting.accountId, phone_e164: p })),
    ];
    if (marks.length) {
      const { error: hErr } = await (supabaseAdmin as any).from("inbox_hidden").insert(marks);
      if (hErr) throw hErr;
    }
    return { ok: true };
  });

const ReplySchema = z.object({
  phone: z.string().regex(/^\+[1-9][0-9]{6,14}$/, "Phone must be E.164"),
  body: z.string().trim().min(1).max(1600),
});

export const sendReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ReplySchema.parse(d))
  .handler(async ({ data, context }) => {
    const acting = await resolveActingAccount(context.userId);
    assertPermission(acting, "inbox");
    const { supabase } = context;
    const accountId = acting.accountId;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // An opted-out number must never be texted again, not even from the inbox.
    const { assertNotSuppressed } = await import("./suppression.server");
    await assertNotSuppressed(accountId, data.phone);

    const { data: lastInbound, error: inboundErr } = await supabaseAdmin
      .from("sms_thread_messages")
      .select("to_number").eq("account_id", accountId).eq("phone_e164", data.phone)
      .eq("direction", "inbound").order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (inboundErr) throw new Error("Could not load this conversation. Please try again.");
    // Inbox replies are only allowed inside an existing conversation started by the recipient.
    if (!lastInbound) throw new Error("You can only reply to numbers that have texted this business.");
    void supabase;
    const { data: assets } = await supabaseAdmin
      .from("sender_assets")
      .select("telnyx_messaging_profile_id,phone_number,sender_kind,country_code,verification_status")
      .eq("account_id", accountId);
    const eligible = (assets ?? []).filter(
      (a) => a.verification_status === "verified" && (a.telnyx_messaging_profile_id || a.phone_number),
    );
    if (eligible.length === 0) throw new Error("No verified sender is available. Finish SMS setup before replying.");
    const matchByLast = lastInbound?.to_number
      ? eligible.find((a) => a.phone_number === lastInbound.to_number)
      : null;
    const asset = matchByLast ?? eligible[0];

    // ── Price the reply and verify balance before sending.
    const { calculateSegments } = await import("./sms-segments");
    const { countryFromPhone } = await import("./country-from-phone");
    const { data: ratesData } = await supabaseAdmin
      .from("country_rates")
      .select("country_code,dial_prefix,sell_price,active")
      .eq("active", true);
    const rates = (ratesData ?? []) as Array<{ country_code: string; dial_prefix: string; sell_price: number; active: boolean }>;
    const dial = rates.map((r) => ({ country_code: r.country_code, dial_prefix: r.dial_prefix }));
    const cc = countryFromPhone(data.phone, dial) ?? asset.country_code ?? "US";
    const rate = rates.find((r) => r.country_code === cc);
    const segs = calculateSegments(data.body).segments || 1;
    const unit = rate ? Number(rate.sell_price) : 0;
    const cost = +(segs * unit).toFixed(4);

    const { data: bal } = await supabaseAdmin
      .from("accounts").select("credit_balance").eq("id", accountId).maybeSingle();
    const currentBalance = Number(bal?.credit_balance ?? 0);
    if (cost > 0 && currentBalance < cost) {
      throw new Error(
        `Insufficient credit to send reply. Needed $${cost.toFixed(4)}, balance $${currentBalance.toFixed(2)}. Please top up your account or contact support`,
      );
    }

    // ── Compliance firewall on inbox replies (1:1 conversation).
    const { screenMessageContent } = await import("./content-screening.server");
    const { TOS_CURRENT_VERSION } = await import("./tos");
    const { data: acct } = await supabaseAdmin
      .from("accounts")
      .select("tos_current_version_accepted, sending_suspended_at")
      .eq("id", accountId)
      .maybeSingle();
    if (acct?.sending_suspended_at) throw new Error("Sending suspended. Contact support.");
    if (acct?.tos_current_version_accepted !== TOS_CURRENT_VERSION) {
      throw new Error("Please accept the updated Terms of Service before replying.");
    }
    const screen = await screenMessageContent(data.body, accountId, {
      phoneE164: data.phone,
      context: "inbox_reply",
      skipReviewQueue: true,
    });
    if (!screen.passed) {
      const top = screen.blockedReasons.slice(0, 2).join(" · ") || "content policy";
      throw new Error(
        `Reply blocked. Reason: ${top}. Rephrase and try again (avoid restricted keywords, shortened links, or missing opt-out language), or contact support if you believe this was flagged in error. Risk score ${screen.riskScore}/100.`,
      );
    }

    const { sendMessage, safeTelnyxCall } = await import("./telnyx.server");
    const result = await safeTelnyxCall(
      "send_reply",
      { userId: accountId, messagingProfileId: asset.telnyx_messaging_profile_id ?? null },
      () => sendMessage({
        accountId,
        to: data.phone,
        text: data.body,
        from: asset.phone_number ?? undefined,
        messagingProfileId: asset.telnyx_messaging_profile_id ?? undefined,
      }),
    );

    await supabaseAdmin.from("sms_thread_messages").insert({
      account_id: accountId,
      phone_e164: data.phone,
      direction: "outbound",
      body: data.body,
      from_number: asset.phone_number ?? null,
      to_number: data.phone,
      provider_sid: result.id ?? null,
      status: result.to?.[0]?.status ?? "sent",
    });

    // Debit tenant credit for the reply (silent — no user-facing pricing detail here).
    if (cost > 0) {
      try {
        await (supabaseAdmin.rpc as any)("debit_account", {
          _account_id: accountId,
          _amount: cost,
          _campaign_id: null,
          _description: `SMS reply → ${data.phone} (${cc}) × ${segs}`,
        });
      } catch { /* balance re-checked above; ignore transient errors */ }
    }
    try {
      const { forwardSmsToGorgias } = await import("./gorgias.server");
      await forwardSmsToGorgias({
        accountId, phone: data.phone,
        fromNumber: asset.phone_number ?? null, body: data.body, direction: "outbound",
      });
    } catch { /* ignore */ }
    return { ok: true, sid: result.id as string };
  });

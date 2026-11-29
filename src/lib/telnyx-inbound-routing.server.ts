const STOP_WORDS = ["STOP", "UNSUBSCRIBE", "CANCEL", "END", "QUIT", "STOPALL"];
const RESUB_WORDS = ["START", "UNSTOP", "YES"];

type OutboundCandidate = {
  accountId: string;
  sender: string | null;
  createdAt: string;
};

function newestFirst(a: OutboundCandidate, b: OutboundCandidate) {
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
}

export async function handleTelnyxInboundMessage(payload: any) {
  const p = payload?.data?.payload ?? {};
  const from: string | undefined = p?.from?.phone_number;
  const to: string | undefined = Array.isArray(p?.to) ? p.to[0]?.phone_number : undefined;
  const bodyText: string = (p?.text ?? "").trim();
  const providerSid: string | null = p?.id ?? null;
  const occurredAt: string = p?.received_at ?? p?.created_at ?? payload?.data?.occurred_at ?? new Date().toISOString();
  if (!from) return;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;

  const numberOwners = new Set<string>();
  if (to) {
    const { data: assets, error: assetError } = await admin
      .from("sender_assets")
      .select("account_id")
      .eq("phone_number", to);
    if (assetError) throw assetError;
    for (const a of assets ?? []) numberOwners.add(a.account_id);

    const { data: numRows, error: numberError } = await admin
      .from("numbers")
      .select("account_id")
      .eq("phone_number", to).neq("status", "released");
    if (numberError) throw numberError;
    for (const n of numRows ?? []) numberOwners.add(n.account_id);

    const { data: lines, error: lineError } = await admin
      .from("tenant_twilio_lines")
      .select("account_id")
      .eq("phone_number", to).neq("status", "released");
    if (lineError) throw lineError;
    for (const l of lines ?? []) numberOwners.add(l.account_id);
  }

  const { data: profiles, error: profileError } = await admin
    .from("profiles")
    .select("id, account_id")
    .eq("phone_e164", from);
  if (profileError) throw profileError;

  const upper = bodyText.toUpperCase();
  if (STOP_WORDS.includes(upper)) {
    for (const pr of profiles ?? []) {
      await admin.from("consents").upsert({
        profile_id: pr.id,
        channel: "sms",
        status: "unsubscribed",
        source: "inbound_stop",
        consented_at: new Date().toISOString(),
      }, { onConflict: "profile_id,channel" });
      await admin.from("suppressions").upsert({
        account_id: pr.account_id,
        phone_e164: from,
        reason: "inbound_stop",
        source: "telnyx_inbound",
      }, { onConflict: "account_id,phone_e164" });
    }
  } else if (RESUB_WORDS.includes(upper)) {
    for (const pr of profiles ?? []) {
      await admin.from("consents").upsert({
        profile_id: pr.id,
        channel: "sms",
        status: "subscribed",
        source: "inbound_start",
        consented_at: new Date().toISOString(),
      }, { onConflict: "profile_id,channel" });
      await admin.from("suppressions").delete()
        .eq("account_id", pr.account_id)
        .eq("phone_e164", from);
    }
  }

  const accountIds = new Set<string>();
  const candidates: OutboundCandidate[] = [];

  const { data: recentCampaignMessages, error: campaignError } = await admin
    .from("messages")
    .select("created_at, sender_used, campaigns!inner(account_id)")
    .eq("phone_e164", from)
    .not("provider_message_id", "is", null)
    .lte("created_at", occurredAt)
    .order("created_at", { ascending: false })
    .limit(50);
  if (campaignError) throw campaignError;

  for (const row of recentCampaignMessages ?? []) {
    const accountId = row.campaigns?.account_id;
    if (!accountId) continue;
    candidates.push({ accountId, sender: row.sender_used ?? null, createdAt: row.created_at });
  }

  const { data: recentThreadReplies, error: threadError } = await admin
    .from("sms_thread_messages")
    .select("account_id, from_number, created_at")
    .eq("phone_e164", from)
    .eq("direction", "outbound")
    .lte("created_at", occurredAt)
    .order("created_at", { ascending: false })
    .limit(50);
  if (threadError) throw threadError;

  for (const row of recentThreadReplies ?? []) {
    if (!row.account_id) continue;
    candidates.push({ accountId: row.account_id, sender: row.from_number ?? null, createdAt: row.created_at });
  }

  candidates.sort(newestFirst);
  const ownsDestination = (accountId: string) => numberOwners.size === 0 || numberOwners.has(accountId);
  const exactSender = to
    ? candidates.find((candidate) => candidate.sender === to && ownsDestination(candidate.accountId))
    : undefined;
  const latestSender = candidates.find((candidate) => ownsDestination(candidate.accountId));

  if (exactSender) {
    accountIds.add(exactSender.accountId);
  } else if (latestSender) {
    accountIds.add(latestSender.accountId);
  } else if (numberOwners.size === 1) {
    const soleOwner = Array.from(numberOwners)[0];
    if (soleOwner) accountIds.add(soleOwner);
  }

  // Opt-out must stick even when the number is not a saved contact: suppress it
  // for every account that could text it (resolved sender account + owners of
  // the number it replied to).
  const suppressionTargets = new Set<string>([...accountIds, ...numberOwners]);
  if (suppressionTargets.size > 0) {
    if (STOP_WORDS.includes(upper)) {
      const { recordOptOut } = await import("@/lib/suppression.server");
      await recordOptOut({ accountIds: suppressionTargets, phone: from });
    } else if (RESUB_WORDS.includes(upper)) {
      const { clearOptOut } = await import("@/lib/suppression.server");
      await clearOptOut({ accountIds: suppressionTargets, phone: from });
    }
  }

  if (!bodyText || accountIds.size === 0) return;

  let targetAccountIds = Array.from(accountIds);
  if (providerSid) {
    const { data: existing, error: existingError } = await admin
      .from("sms_thread_messages")
      .select("account_id")
      .eq("provider_sid", providerSid)
      .in("account_id", targetAccountIds);
    if (existingError) throw existingError;
    const alreadyInserted = new Set((existing ?? []).map((row: { account_id: string }) => row.account_id));
    targetAccountIds = targetAccountIds.filter((accountId) => !alreadyInserted.has(accountId));
  }

  if (targetAccountIds.length === 0) return;

  const { data: inserted, error: insertError } = await admin.rpc("persist_inbound_sms", {
    _messages: targetAccountIds.map((account_id) => ({
      account_id,
      phone_e164: from,
      body: bodyText,
      from_number: from,
      to_number: to ?? null,
      provider_sid: providerSid,
      created_at: occurredAt,
    })),
  });
  if (insertError) throw insertError;
  targetAccountIds = (inserted ?? []).map((row: { account_id: string }) => row.account_id);
  if (!targetAccountIds.length) return;

  try {
    const { enqueueTenantWebhook } = await import("@/lib/tenant-api.server");
    await Promise.all(targetAccountIds.flatMap((accountId) => {
      const events: Promise<void>[] = [enqueueTenantWebhook(accountId, "reply.received", providerSid ?? `${from}:${occurredAt}`, {
        phone: from, from_number: from, to_number: to ?? null, body: bodyText, received_at: occurredAt,
      })];
      if (STOP_WORDS.includes(upper)) events.push(enqueueTenantWebhook(accountId, "contact.opted_out", from, { phone: from, source: "inbound_stop", occurred_at: occurredAt }));
      if (RESUB_WORDS.includes(upper)) events.push(enqueueTenantWebhook(accountId, "contact.opted_in", from, { phone: from, source: "inbound_start", occurred_at: occurredAt }));
      return events;
    }));
  } catch {
    // Tenant webhook delivery is best-effort and cannot block inbound handling.
  }

  // A genuine reply (not a bare STOP) demonstrates two-way engagement, which
  // exempts this contact from the per-recipient frequency cap going forward.
  if (!STOP_WORDS.includes(upper)) {
    const engagedProfileIds = (profiles ?? [])
      .filter((pr: any) => targetAccountIds.includes(pr.account_id))
      .map((pr: any) => pr.id);
    if (engagedProfileIds.length > 0) {
      await admin.from("profiles").update({ two_way_opt_in: true }).in("id", engagedProfileIds);
    }

    // Keyword automations: a single-word reply may start a tenant's flow.
    try {
      const keyword = upper.trim().split(/\s+/)[0] ?? "";
      if (keyword && keyword.length <= 40) {
        const { enqueueFlowTriggers } = await import("@/lib/flows.server");
        await Promise.all(
          targetAccountIds.map((accountId) =>
            enqueueFlowTriggers({ accountId, phone: from, trigger: "keyword_reply", keyword }),
          ),
        );
      }
    } catch {
      // never block inbound handling on automations
    }
  }

  // Saved automation graphs: reply-driven triggers and wait-for-reply branches.
  try {
    const { fireAutomationTrigger, handleInboundForAutomations } = await import("@/lib/automation-engine.server");
    const optedOut = STOP_WORDS.includes(upper);
    const keyword = upper.trim().split(/\s+/)[0] ?? "";
    await Promise.all(
      targetAccountIds.flatMap((accountId) => [
        handleInboundForAutomations({ accountId, phone: from, body: bodyText, optedOut }),
        optedOut
          ? fireAutomationTrigger({ accountId, phone: from, type: "trigger.opted_out" })
          : fireAutomationTrigger({ accountId, phone: from, type: "trigger.sms_received", payload: { body: bodyText } }),
        !optedOut && keyword
          ? fireAutomationTrigger({ accountId, phone: from, type: "trigger.keyword_received", keyword })
          : Promise.resolve(null),
      ]),
    );
  } catch {
    // automations must never break inbound handling
  }


  try {
    const { forwardSmsToGorgias } = await import("@/lib/gorgias.server");
    await Promise.all(
      targetAccountIds.map((accountId) =>
        forwardSmsToGorgias({
          accountId,
          phone: from,
          fromNumber: to ?? null,
          body: bodyText,
          direction: "inbound",
        }),
      ),
    );
  } catch {
    // best effort
  }
}

/**
 * Recover inbound messages that did not reach the webhook. This is intentionally
 * idempotent: handleTelnyxInboundMessage ignores provider ids already stored for
 * the tenant selected by the same sender/recipient routing rules.
 */
export async function recoverRecentTelnyxInboundMessages(limit = 100) {
  const { listRecentInboundWebhookPayloads } = await import("@/lib/telnyx.server");
  const messages = await listRecentInboundWebhookPayloads(limit);
  let processed = 0;
  for (const webhook of messages) {
    const before = webhook?.payload?.id;
    if (!before) continue;
    await handleTelnyxInboundMessage({
      data: {
        event_type: "message.received",
        occurred_at: webhook.occurred_at ?? webhook.payload?.received_at ?? new Date().toISOString(),
        payload: webhook.payload,
      },
    });
    processed += 1;
  }
  return { checked: messages.length, processed };
}
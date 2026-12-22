import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const TestSendSchema = z.object({
  to: z.string().regex(/^\+[1-9][0-9]{6,14}$/, "Phone must be E.164, e.g. +15551234567"),
  body: z.string().trim().min(1).max(1600),
  country: z.string().length(2).optional(),
  mediaUrl: z.string().url().max(2048).optional(),
});

export const TEST_SEND_DAILY_LIMIT = 5;

function startOfUtcDayIso() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

export const getTestSendUsage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const since = startOfUtcDayIso();
    const { count } = await supabase
      .from("campaign_test_sends")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", since);
    const used = count ?? 0;
    const reset = new Date();
    reset.setUTCHours(24, 0, 0, 0);
    return {
      used,
      limit: TEST_SEND_DAILY_LIMIT,
      remaining: Math.max(0, TEST_SEND_DAILY_LIMIT - used),
      resetsAt: reset.toISOString(),
    };
  });

export const sendTestSms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => TestSendSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { resolveActingAccount, assertPermission } = await import("./acting-account.server");
    const acting = await resolveActingAccount(userId);
    assertPermission(acting, "campaigns");
    if (!acting.isOwner && acting.role === "viewer") {
      throw new Error("Read-only team members cannot send test messages. Ask the business owner for edit access.");
    }
    const accountId = acting.accountId;
    {
      const { overdueLineFee } = await import("./twilio-line-fees.server");
      if (await overdueLineFee(accountId)) {
        const { LINE_FEE_BLOCK_MESSAGE } = await import("./twilio-lines-rules");
        throw new Error(LINE_FEE_BLOCK_MESSAGE);
      }
    }

    const sinceDay = startOfUtcDayIso();
    const { count: usedToday } = await supabase
      .from("campaign_test_sends")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", sinceDay);
    if ((usedToday ?? 0) >= TEST_SEND_DAILY_LIMIT) {
      throw new Error(`Daily test limit reached (${TEST_SEND_DAILY_LIMIT}/day). Try again tomorrow (resets 00:00 UTC).`);
    }

    let countryCode = data.country?.toUpperCase();
    if (!countryCode) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: rates } = await supabaseAdmin
        .from("country_rates").select("country_code,dial_prefix").eq("active", true);
      const { countryFromPhone } = await import("./country-from-phone");
      countryCode = countryFromPhone(data.to, (rates ?? []) as any) ?? undefined;
    }

    const { data: allAssets, error: assetsError } = await supabase
      .from("sender_assets")
      .select("telnyx_messaging_profile_id,phone_number,sender_kind,country_code,verification_status")
      .eq("account_id", accountId);
    if (assetsError) throw new Error(assetsError.message);

    function rank(a: any) {
      let s = 0;
      if (countryCode && a.country_code === countryCode) s += 1000;
      if (a.phone_number) s += 100;
      if (a.telnyx_messaging_profile_id) s += 80;
      if (a.sender_kind !== "sender_id") s += 20;
      return s;
    }
    const eligible = [...(allAssets ?? [])].filter(
      (a) => a.verification_status === "verified" && (a.telnyx_messaging_profile_id || a.phone_number),
    );
    const countryEligible = countryCode
      ? eligible.filter(
          (a) =>
            a.country_code === countryCode ||
            // Verified North American toll-free and local numbers can route to
            // both US and Canada.
            ((countryCode === "US" || countryCode === "CA" || countryCode === "PR") &&
              (a.sender_kind === "toll_free" || a.sender_kind === "local") &&
              (a.country_code === "US" || a.country_code === "CA")),
        )
      : eligible;
    const ranked = countryEligible.sort((x, y) => rank(y) - rank(x));
    const asset = ranked[0];
    if (!asset) {
      throw new Error(
        countryCode
          ? `No verified sender is available for ${countryCode}. Approve a ${countryCode} number before testing.`
          : "No verified sender is available yet. Finish SMS setup before testing.",
      );
    }

    // A paid-up dedicated North American line does not use a messaging
    // profile. Do not provision an unrelated connection before reaching it.
    const { ownLineApplies } = await import("./twilio-lines-rules");
    const { activeLineFor } = await import("./twilio-lines.server");
    const dedicatedLine = ownLineApplies(data.to, Boolean(data.mediaUrl))
      ? await activeLineFor(accountId)
      : null;
    const usesDedicatedLine = dedicatedLine?.from === asset.phone_number;
    const { isInfobipDestination } = await import("./infobip-routing");
    const usesInternationalSms = isInfobipDestination(data.to, { hasMedia: Boolean(data.mediaUrl) });
    // Profile-based sends require a UUID, never an MG/AC SID.
    const { isValidTelnyxUuid, ensureMessagingProfileForAccount } = await import("./telnyx.server");
    let messagingProfileId: string | null | undefined = isValidTelnyxUuid(asset.telnyx_messaging_profile_id)
      ? asset.telnyx_messaging_profile_id
      : null;
    if (!usesDedicatedLine && !usesInternationalSms && !messagingProfileId) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: acct } = await supabaseAdmin
        .from("accounts")
        .select("telnyx_messaging_profile_id")
        .eq("id", accountId)
        .maybeSingle();
      messagingProfileId = isValidTelnyxUuid(acct?.telnyx_messaging_profile_id)
        ? acct?.telnyx_messaging_profile_id
        : null;
    }
    if (!usesDedicatedLine && !usesInternationalSms && !messagingProfileId) {
      // Auto-provision a Telnyx Messaging Profile for this account on first use.
      messagingProfileId = await ensureMessagingProfileForAccount(accountId);
    }

    // ── Opt-out firewall: an opted-out number must never be texted again.
    const { assertNotSuppressed } = await import("./suppression.server");
    await assertNotSuppressed(accountId, data.to);
    // Tests only go to subscribed contacts of this business, never arbitrary numbers.
    {
      const { assertSubscribedSmsContact } = await import("./sms-recipient-guard.server");
      await assertSubscribedSmsContact(accountId, data.to);
    }

    // ── Compliance firewall: screen every outbound message BEFORE Telnyx.
    const { screenMessageContent } = await import("./content-screening.server");
    const { TOS_CURRENT_VERSION } = await import("./tos");
    const { TEST_CONTENT_BLOCK_PREFIX } = await import("./content-appeal-rules");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: acct } = await supabaseAdmin
      .from("accounts")
      .select("tos_current_version_accepted, sending_suspended_at")
      .eq("id", accountId)
      .maybeSingle();
    if (acct?.sending_suspended_at) {
      throw new Error("Your sending has been suspended by an admin. Contact support.");
    }
    if (acct?.tos_current_version_accepted !== TOS_CURRENT_VERSION) {
      throw new Error("Please accept the updated Terms of Service before sending.");
    }
    const screen = await screenMessageContent(data.body, accountId, {
      phoneE164: data.to,
      context: "test_send",
      skipReviewQueue: true, // test sends can't wait 2h for review
    });
    if (!screen.passed) {
      const top = screen.blockedReasons.slice(0, 2).join(" · ") || "content policy violation";
      throw new Error(
        `${TEST_CONTENT_BLOCK_PREFIX} Reason: ${top}. Edit the message (add STOP to opt out, remove risky links, avoid wording that sounds like prohibited goods/services) and try again, or contact support if you believe this was flagged in error. Risk score ${screen.riskScore}/100.`,
      );
    }

    const { sendMessage, safeTelnyxCall } = await import("./telnyx.server");
    const { publicCampaignMediaUrl } = await import("./campaign-media");
    // Mirror the campaign dispatcher: picture messages only to US/CA (+1);
    // elsewhere send the text with an image link instead.
    const testPublicMedia = data.mediaUrl
      ? publicCampaignMediaUrl(data.mediaUrl, (process.env.PUBLIC_BASE_URL ?? "https://xellvio.com").replace(/\/$/, ""))
      : null;
    const testSupportsMms = data.to.trim().startsWith("+1");
    const testMediaUrls = testPublicMedia && testSupportsMms ? [testPublicMedia] : undefined;
    const testText = testPublicMedia && !testSupportsMms ? `${data.body}\n\nImage: ${testPublicMedia}` : data.body;
    try {
      const result = await safeTelnyxCall(
        "send_test_sms",
        { userId: accountId, messagingProfileId },
        () => sendMessage({
          accountId,
          to: data.to,
          text: testText,
          from: asset.phone_number ?? undefined,
          messagingProfileId: messagingProfileId ?? undefined,
          mediaUrls: testMediaUrls,
        }),
      );
      await supabase.from("campaign_test_sends").insert({
        user_id: userId,
        to_phone: data.to,
        twilio_sid: result.id,
      });
      return {
        sid: result.id,
        status: result.to?.[0]?.status ?? "queued",
        from: (asset.phone_number ?? asset.telnyx_messaging_profile_id) as string,
        sender_kind: asset.sender_kind as string,
        country: asset.country_code as string,
      };
    } catch (e: any) {
      throw new Error(String(e?.message ?? "Send failed. Please contact support.").replace(/telnyx/gi, "carrier"));
    }
  });

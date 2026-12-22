// A business can ask an admin to review a campaign the content check blocked.
// Approval covers only the exact message the admin read (content-appeal-rules)
// and releases the campaign to the normal dispatcher; every other sending
// safeguard (holds, balance, sender, opt-outs, per-contact wording) still runs.

import { appealRefusal, appealState, approvalMatches, statusAfterApproval, type AppealState } from "./content-appeal-rules";

const APPEAL_COLUMNS = "id, kind, status, message_text, media_url, reviewer_note, created_at, resolved_at";

async function appealRows(db: any, campaignId: string): Promise<any[]> {
  const { data, error } = await db
    .from("review_queue")
    .select(APPEAL_COLUMNS)
    .eq("campaign_id", campaignId)
    .eq("kind", "appeal")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** True when an admin approved this campaign's exact current message. Fails closed. */
export async function campaignContentApproved(
  db: any,
  campaign: { id: string; message_body?: string | null; media_url?: string | null },
): Promise<boolean> {
  try {
    const { data, error } = await db
      .from("review_queue")
      .select("kind, status, message_text, media_url")
      .eq("campaign_id", campaign.id)
      .eq("kind", "appeal")
      .eq("status", "approved")
      .limit(5);
    if (error || !Array.isArray(data)) return false;
    return data.some((r: any) => approvalMatches(r, campaign));
  } catch {
    return false;
  }
}

export type CampaignReviewStatus = {
  state: AppealState;
  canRequest: boolean;
  refusal: string | null;
  reviewerNote: string | null;
  requestedAt: string | null;
};

async function loadForAppeal(db: any, campaignId: string, accountId: string) {
  const { data: campaign, error } = await db
    .from("campaigns")
    .select("id, account_id, name, status, message_body, media_url, paused_reason")
    .eq("id", campaignId)
    .eq("account_id", accountId)
    .maybeSingle();
  if (error || !campaign) throw new Error("Campaign not found");
  const [{ count: planned }, { data: acct }, rows] = await Promise.all([
    db.from("messages").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId),
    db.from("accounts").select("onboarding_status, sending_suspended_at, suspended_at").eq("id", accountId).maybeSingle(),
    appealRows(db, campaignId),
  ]);
  const accountSuspended = !acct || acct.onboarding_status === "suspended" || !!acct.sending_suspended_at || !!acct.suspended_at;
  return { campaign, rows, plannedMessages: planned ?? 0, accountSuspended };
}

export async function campaignReviewStatus(db: any, campaignId: string, accountId: string): Promise<CampaignReviewStatus> {
  const ctx = await loadForAppeal(db, campaignId, accountId);
  const refusal = appealRefusal(ctx);
  const state = appealState(ctx.rows, ctx.campaign);
  const current = ctx.rows.find((r: any) => r.message_text === (ctx.campaign.message_body ?? ""));
  return {
    state,
    canRequest: refusal === null,
    refusal,
    reviewerNote: state === "rejected" ? (current?.reviewer_note ?? null) : null,
    requestedAt: current?.created_at ?? null,
  };
}

/** Why the check stopped it, for the admin. Never logs a warning or a block. */
async function blockReasons(db: any, campaign: any): Promise<{ score: number; reasons: any[] }> {
  const { data: logged } = await db
    .from("content_screening_log")
    .select("risk_score, blocked_reasons")
    .eq("account_id", campaign.account_id)
    // A test text is screened before the campaign exists, so its block is
    // recorded against the business only.
    .or(`campaign_id.eq.${campaign.id},campaign_id.is.null`)
    .eq("message_text", campaign.message_body)
    .eq("action_taken", "blocked")
    .order("created_at", { ascending: false })
    .limit(1);
  const first = logged?.[0];
  if (first && Array.isArray(first.blocked_reasons) && first.blocked_reasons.length) {
    return { score: Number(first.risk_score ?? 0), reasons: first.blocked_reasons };
  }
  try {
    const { keywordScan } = await import("./content-scanner");
    let scan = keywordScan(campaign.message_body ?? "");
    if (scan.allowed && scan.confidence !== "keyword") {
      const { aiScan } = await import("./ai-content-scan.server");
      scan = await aiScan(campaign.message_body ?? "");
    }
    if (!scan.allowed || scan.confidence === "keyword") {
      return {
        score: 80,
        reasons: [{ code: `category:${scan.category ?? "flagged"}`, message: scan.reason ?? "Flagged by the content check.", score: 80 }],
      };
    }
  } catch (e) {
    console.error("[content-appeal] could not read the block reason", e);
  }
  return {
    score: 70,
    reasons: [{ code: "blocked", message: campaign.paused_reason ?? "Blocked by the content check at launch.", score: 70 }],
  };
}

export async function requestCampaignReview(
  db: any,
  input: { campaignId: string; accountId: string; userId: string; note: string; userAgent?: string },
): Promise<{ ok: true }> {
  const ctx = await loadForAppeal(db, input.campaignId, input.accountId);
  const refusal = appealRefusal(ctx);
  if (refusal) throw new Error(refusal);

  const { score, reasons } = await blockReasons(db, ctx.campaign);
  const { error } = await db.from("review_queue").insert({
    account_id: input.accountId,
    campaign_id: input.campaignId,
    kind: "appeal",
    status: "pending",
    message_text: ctx.campaign.message_body,
    media_url: ctx.campaign.media_url ?? null,
    risk_score: score,
    blocked_reasons: reasons,
    requested_by: input.userId,
    tenant_note: input.note,
  });
  if (error) {
    // The one-pending-request index: someone on the team already asked.
    if (String(error.code) === "23505") throw new Error("This campaign is already waiting for review.");
    throw new Error("Could not submit the review request. Please try again.");
  }

  // The business confirmed the sending rules again when asking for the review;
  // the dispatcher needs this record before it will send the campaign.
  const { TOS_CURRENT_VERSION } = await import("./tos");
  await db.from("campaign_tos_acceptances").upsert(
    {
      campaign_id: input.campaignId,
      tenant_account_id: input.userId,
      tos_version: TOS_CURRENT_VERSION,
      user_agent: input.userAgent ?? null,
    },
    { onConflict: "campaign_id" },
  );

  try {
    const { sendAdminPush } = await import("./admin-push.server");
    await sendAdminPush({
      title: "Campaign waiting for content review",
      body: `"${ctx.campaign.name ?? "Campaign"}" was blocked and the business asked for a review.`,
      url: "/admin/review-queue",
      tag: `content-review-${input.campaignId}`,
    });
  } catch (e) {
    console.error("[content-appeal] admin alert failed", e);
  }
  return { ok: true };
}

export async function resolveCampaignAppeal(
  db: any,
  input: { reviewId: string; action: "approve" | "reject"; note?: string | null; reviewerId: string },
): Promise<{ ok: true; campaignStatus: string }> {
  const { data: row } = await db
    .from("review_queue")
    .select("id, account_id, campaign_id, kind, status, message_text, media_url")
    .eq("id", input.reviewId)
    .maybeSingle();
  if (!row || row.kind !== "appeal" || !row.campaign_id) throw new Error("Review entry not found");
  if (row.status !== "pending") throw new Error("Review already resolved");

  const { data: campaign } = await db
    .from("campaigns")
    .select("id, account_id, status, message_body, media_url, send_mode, schedule_at")
    .eq("id", row.campaign_id)
    .maybeSingle();
  if (!campaign) throw new Error("The campaign no longer exists.");

  const resolved = {
    reviewer_id: input.reviewerId,
    reviewer_note: input.note ?? null,
    resolved_at: new Date().toISOString(),
  };

  if (input.action === "reject") {
    const { data: done } = await db.from("review_queue")
      .update({ ...resolved, status: "rejected" }).eq("id", row.id).eq("status", "pending").select("id");
    if (!done?.length) throw new Error("Review already resolved");
    await db.from("campaigns")
      .update({ paused_reason: `Rejected in review: ${input.note || "this content is not allowed."}` })
      .eq("id", campaign.id).eq("status", "blocked_content");
    return { ok: true, campaignStatus: "blocked_content" };
  }

  if (campaign.status !== "blocked_content") throw new Error(`This campaign is now "${campaign.status}", so it can no longer be approved here.`);
  if (!approvalMatches({ ...row, status: "approved" }, campaign)) {
    throw new Error("The message was changed after the review was requested. Reject this request; the business must submit the new wording.");
  }
  const { data: acct } = await db.from("accounts")
    .select("onboarding_status, sending_suspended_at, suspended_at").eq("id", campaign.account_id).maybeSingle();
  if (!acct || acct.onboarding_status === "suspended" || acct.sending_suspended_at || acct.suspended_at) {
    throw new Error("This account's sending is on hold. Lift the hold first, then approve.");
  }

  const { data: done } = await db.from("review_queue")
    .update({ ...resolved, status: "approved" }).eq("id", row.id).eq("status", "pending").select("id");
  if (!done?.length) throw new Error("Review already resolved");

  // An approved message was not a violation: its blocks stop counting as warnings.
  await db.from("content_screening_log")
    .update({ action_taken: "overturned" })
    .eq("campaign_id", campaign.id).eq("message_text", row.message_text).eq("action_taken", "blocked");
  // The same wording refused as a test text, before the campaign existed.
  await db.from("content_screening_log")
    .update({ action_taken: "overturned" })
    .eq("account_id", campaign.account_id).is("campaign_id", null)
    .eq("message_text", row.message_text).eq("action_taken", "blocked");

  // Drop a leftover screening claim so the first dispatch pass is not deferred.
  const { screeningClaimName } = await import("./dispatch-campaign-guard");
  await db.from("dispatch_locks").delete().eq("name", screeningClaimName(campaign.id, row.message_text ?? ""));

  const next = statusAfterApproval(campaign);
  const { data: released } = await db.from("campaigns")
    .update({ status: next, paused_reason: null, paused_at: null })
    .eq("id", campaign.id).eq("status", "blocked_content").eq("message_body", row.message_text)
    .select("id");
  if (!released?.length) {
    await db.from("review_queue")
      .update({ status: "pending", reviewer_id: null, reviewer_note: null, resolved_at: null }).eq("id", row.id);
    throw new Error("The campaign changed while it was being approved. Refresh and try again.");
  }
  await db.from("events").insert({
    account_id: campaign.account_id,
    type: "campaign_review_approved",
    payload: { campaign_id: campaign.id, review_id: row.id, reviewer_id: input.reviewerId },
  });
  return { ok: true, campaignStatus: next };
}

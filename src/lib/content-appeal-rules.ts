// Rules for a business asking an admin to review a campaign the content check
// blocked. Pure so they can be tested; the server module applies them.

export const APPEAL_NOTE_MIN = 10;
export const APPEAL_NOTE_MAX = 1000;

/**
 * How a test text refused by the content check starts. The campaign builder
 * recognises it to offer a review, since a test must pass before launch.
 */
export const TEST_CONTENT_BLOCK_PREFIX = "Message blocked before sending.";

export function isContentCheckRefusal(message: string | null | undefined): boolean {
  return (message ?? "").includes(TEST_CONTENT_BLOCK_PREFIX);
}

export type AppealRow = {
  kind?: string | null;
  status?: string | null;
  message_text?: string | null;
  media_url?: string | null;
};

export type AppealCampaign = {
  status?: string | null;
  message_body?: string | null;
  media_url?: string | null;
};

function sameContent(row: AppealRow, campaign: AppealCampaign): boolean {
  return (
    (row.message_text ?? "") === (campaign.message_body ?? "") &&
    (row.media_url ?? null) === (campaign.media_url ?? null)
  );
}

/**
 * An admin approval only covers the exact message (and picture) the admin
 * read. Any later edit to the campaign voids it, so the normal content check
 * applies again.
 */
export function approvalMatches(row: AppealRow, campaign: AppealCampaign): boolean {
  return row.kind === "appeal" && row.status === "approved" && sameContent(row, campaign);
}

export type AppealState = "none" | "pending" | "approved" | "rejected";

/** Where this exact message stands; requests for an older wording are ignored. */
export function appealState(rows: AppealRow[], campaign: AppealCampaign): AppealState {
  const mine = rows.filter((r) => r.kind === "appeal" && sameContent(r, campaign));
  if (mine.some((r) => r.status === "approved")) return "approved";
  if (mine.some((r) => r.status === "pending")) return "pending";
  if (mine.some((r) => r.status === "rejected")) return "rejected";
  return "none";
}

/** Why a review cannot be requested, or null when it can. */
export function appealRefusal(input: {
  campaign: AppealCampaign;
  plannedMessages: number;
  accountSuspended: boolean;
  rows: AppealRow[];
}): string | null {
  if (input.accountSuspended) return "This account cannot send right now, so a review cannot be requested.";
  if (input.campaign.status !== "blocked_content") return "Only a campaign stopped by the content check can be sent for review.";
  if (!(input.campaign.message_body ?? "").trim()) return "This campaign has no message to review.";
  // A campaign stopped part-way (for example after the phone networks refused
  // its texts) is a delivery problem, not a content decision to overturn.
  if (input.plannedMessages > 0) return "This campaign already started sending, so it cannot be sent for review. Contact support.";
  const state = appealState(input.rows, input.campaign);
  if (state === "pending") return "This campaign is already waiting for review.";
  if (state === "rejected") return "This message was already reviewed and declined. Change the message and create a new campaign.";
  if (state === "approved") return "This campaign was already approved.";
  return null;
}

/** Approved campaigns send at once unless the business scheduled a later time. */
export function statusAfterApproval(campaign: { send_mode?: string | null; schedule_at?: string | null }, now = Date.now()): "queued" | "scheduled" {
  if (campaign.send_mode === "scheduled" && campaign.schedule_at && new Date(campaign.schedule_at).getTime() > now) return "scheduled";
  return "queued";
}

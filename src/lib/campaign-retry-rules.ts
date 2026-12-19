/** Why a campaign's failed messages may not be retried, or null when a retry is allowed. */
export function campaignRetryRefusal(status: string): string | null {
  if (status === "cancelled") return "Campaign is cancelled — cannot retry";
  // A compliance block is final for this campaign: retries must not requeue it.
  if (status === "blocked_content") return "This campaign was blocked for a content violation and cannot be retried.";
  return null;
}

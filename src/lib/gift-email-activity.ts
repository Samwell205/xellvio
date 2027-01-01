export function giftEmailActivityLabel(event: string | null, tracking: boolean | null) {
  if (event === "opened") return "Open reported";
  if (event === "clicked") return "Link click reported";
  if (tracking === false) return "Open tracking unavailable for this invitation";
  return "No open reported — this does not mean unread";
}

export function matchingGiftEmail(
  emails: { id: string; to: string[]; subject: string; created_at: string }[],
  recipient: string, sentAt: string,
) {
  const matches = emails.filter((email) => email.to.some((to) => to.toLowerCase() === recipient.toLowerCase())
    && email.subject === "Happy New Year — a thank-you gift from Xellvio is waiting for you"
    && Date.parse(email.created_at) >= Date.parse(sentAt)
    && Date.parse(email.created_at) <= Date.parse(sentAt) + 5 * 60_000);
  return matches.length === 1 ? matches[0] ?? null : null;
}
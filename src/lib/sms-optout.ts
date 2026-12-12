export const DEFAULT_SMS_OPT_OUT_FOOTER = "Reply STOP to unsubscribe.";

/** Existing STOP wording is preserved verbatim; never duplicate the opt-out footer. */
export function withSmsOptOut(body: string, footer = DEFAULT_SMS_OPT_OUT_FOOTER): string {
  return /\bstop\b/i.test(body) ? body : `${body}\n${footer}`;
}

/**
 * Older autosaves stored the generated footer even when the tenant wrote no message.
 * Treat that exact footer-only draft as empty; preserve every tenant-written body.
 */
export function campaignDraftMessageBody(body: string): string {
  return body.trim() === DEFAULT_SMS_OPT_OUT_FOOTER ? "" : body;
}
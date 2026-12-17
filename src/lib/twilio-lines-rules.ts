import { isCarrierFundsError } from "./carrier-funds-guard";
// Pure rules for dedicated toll-free lines.

export type LineStatus = "requested" | "account_created" | "number_purchased" | "verification_pending" | "active" | "rejected";

export function mapVerification(status: string | undefined): LineStatus {
  const s = String(status ?? "").toUpperCase();
  if (s === "TWILIO_APPROVED") return "active";
  if (s === "TWILIO_REJECTED") return "rejected";
  return "verification_pending";
}

/**
 * Own line goes first for US/Canada text messages. The shared route is used
 * as backup only when the own line explicitly refused to accept the request
 * (HTTP 4xx/5xx response) — never when the request timed out, because it may
 * already have been accepted and the recipient would get it twice.
 * Twilio 21610 (recipient replied STOP) must never be retried elsewhere.
 */
export function ownLineApplies(to: string, _hasMedia: boolean): boolean {
  // Dedicated lines are US/Canada toll-free numbers, which carry both text
  // and picture messages — media must ride the business's own line too,
  // because the shared route cannot send from that number ("Invalid source
  // number").
  return /^\+1\d{10}$/.test(String(to ?? "").trim());
}

export function fallBackFromOwnLine(err: { lineStatus?: number | null; lineCode?: number | null }): boolean {
  if (!err?.lineStatus) return false; // timeout / network: unknown acceptance
  if (Number(err.lineCode) === 21610) return false; // recipient opted out
  // Carrier account suspended / out of funds: another route cannot help, and
  // every extra refused request lowers the carrier health score. The caller
  // requeues and holds sending instead.
  if (isCarrierFundsError(String(err.lineCode ?? ""))) return false;
  return true;
}

// ── Monthly number fee (owner rule 2026-12-17) ──────────────────────────────
// A business never sends while its number fee is unpaid; it is warned on
// day 1, 7, 23 and 29, and the number is removed on day 30.
export const LINE_FEE_REMOVAL_DAYS = 30;
export const LINE_FEE_NOTICE_DAYS = [0, 7, 23, 29] as const;
export const LINE_FEE_BLOCK_MESSAGE = "Your monthly number fee is overdue. Add credit to send again.";
const DAY_MS = 86_400_000;

/** True while a number the business still holds has an unpaid monthly fee. */
export function lineFeeOverdue(line: { status?: string | null; billing_status?: string | null; phone_number?: string | null } | null | undefined): boolean {
  return Boolean(line && line.phone_number && line.status !== "released" && line.billing_status === "past_due");
}

/** Whole days the fee has been unpaid (0 on the first day). */
export function daysOverdue(pastDueSince: string | Date, now: Date = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(pastDueSince).getTime()) / DAY_MS));
}

/** Highest warning due so far: 1 = day 1, 2 = day 7, 3 = seven days left, 4 = last day. */
export function overdueNoticeStage(days: number): number {
  let stage = 0;
  for (const d of LINE_FEE_NOTICE_DAYS) if (days >= d) stage += 1;
  return stage;
}

export function lineFeeRemovalAt(pastDueSince: string | Date): Date {
  return new Date(new Date(pastDueSince).getTime() + LINE_FEE_REMOVAL_DAYS * DAY_MS);
}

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

/**
 * Owner rule (2026-12-28): a crypto top-up that arrives short is credited
 * automatically for the share that actually arrived, never the full amount.
 */
export function shortPaymentCredit(input: { credits: number; due: number; received: number }): number {
  const credits = Number(input.credits);
  const due = Number(input.due);
  const received = Number(input.received);
  if (!(credits > 0) || !(due > 0) || !(received > 0)) return 0;
  const share = Math.min(1, received / due);
  return Math.floor(credits * share * 100 + 1e-6) / 100;
}

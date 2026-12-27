import { LINE_FEE_REMOVAL_DAYS, daysOverdue, lineFeeOverdue, lineFeeRemovalAt, overdueNoticeStage } from "./twilio-lines-rules";

export type OverdueLineFee = { phoneNumber: string; feeUsd: number; pastDueSince: string; removalAt: string };

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin as any;
}

/** The business's unpaid monthly number fee, or null when nothing is owed. A failed read throws so callers never send by mistake. */
export async function overdueLineFee(accountId: string): Promise<OverdueLineFee | null> {
  const db = await admin();
  const { data, error } = await db.from("tenant_twilio_lines")
    .select("phone_number,status,billing_status,monthly_fee_usd,past_due_since,updated_at")
    .eq("account_id", accountId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!lineFeeOverdue(data)) return null;
  const since = data.past_due_since ?? data.updated_at ?? new Date().toISOString();
  return { phoneNumber: data.phone_number, feeUsd: Number(data.monthly_fee_usd) || 5, pastDueSince: since, removalAt: lineFeeRemovalAt(since).toISOString() };
}

const feeCache = new Map<string, { at: number; value: OverdueLineFee | null }>();
/** Same answer, remembered for 30 seconds, for per-message checks during large sends. */
export async function overdueLineFeeCached(accountId: string): Promise<OverdueLineFee | null> {
  const hit = feeCache.get(accountId);
  if (hit && Date.now() - hit.at < 30_000) return hit.value;
  const value = await overdueLineFee(accountId);
  if (feeCache.size > 500) feeCache.clear();
  feeCache.set(accountId, { at: Date.now(), value });
  return value;
}

const fmtDate = (d: Date) => d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export function overdueNoticeCopy(stage: number, o: { phoneNumber: string; feeUsd: number; removalAt: Date; daysLeft: number }) {
  const fee = `$${o.feeUsd.toFixed(2)}`;
  const when = fmtDate(o.removalAt);
  const left = o.daysLeft <= 1 ? "less than a day" : `${o.daysLeft} days`;
  const pay = `Add credit to your balance and the ${fee} fee is taken automatically within a few minutes. Sending then works again.`;
  if (stage >= 4) return {
    subject: `Last day to keep your number ${o.phoneNumber}`,
    heading: "Last day to keep your number",
    body: `The ${fee} monthly fee for ${o.phoneNumber} is still unpaid, and SMS sending is paused for your business.\n\nIf the fee is not paid, this number will be removed from your account on ${when}. A removed number cannot be restored, and the price paid for it is not returned.\n\n${pay}`,
  };
  if (stage === 3) return {
    subject: `${left} left to keep your number ${o.phoneNumber}`,
    heading: `${left} left to keep your number`,
    body: `The ${fee} monthly fee for ${o.phoneNumber} is still unpaid, and SMS sending is paused for your business.\n\nIf the fee is not paid, this number will be removed from your account on ${when}.\n\n${pay}`,
  };
  if (stage === 2) return {
    subject: `Reminder: the monthly fee for ${o.phoneNumber} is unpaid`,
    heading: "Your monthly number fee is still unpaid",
    body: `We could not take the ${fee} monthly fee for ${o.phoneNumber} because your credit balance is too low. SMS sending is paused for your business until it is paid.\n\nIf the fee stays unpaid, the number will be removed from your account on ${when}.\n\n${pay}`,
  };
  return {
    subject: `Your monthly fee for ${o.phoneNumber} could not be taken`,
    heading: "Your monthly number fee is overdue",
    body: `We could not take the ${fee} monthly fee for ${o.phoneNumber} because your credit balance is too low. SMS sending is paused for your business until it is paid.\n\nIf the fee stays unpaid for ${LINE_FEE_REMOVAL_DAYS} days, the number will be removed from your account on ${when}.\n\n${pay}`,
  };
}

async function recipientFor(db: any, accountId: string): Promise<{ to: string | null; firstName: string }> {
  const { data } = await db.from("accounts").select("email,contact_email,full_name").eq("id", accountId).maybeSingle();
  return { to: data?.contact_email || data?.email || null, firstName: String(data?.full_name ?? "").split(" ")[0] || "there" };
}

/** Hourly: send each overdue business the warning that is due, once, and the final notice after a removal. */
export async function runNumberFeeNotices(limit = 100): Promise<{ warned: number; removedNotices: number }> {
  const db = await admin();
  const { sendBrandedEmail } = await import("./email/send-internal.server");
  const now = new Date();
  let warned = 0;
  let removedNotices = 0;

  const { data: overdue, error } = await db.from("tenant_twilio_lines")
    .select("account_id,phone_number,monthly_fee_usd,past_due_since,overdue_notice_stage")
    .eq("billing_status", "past_due").neq("status", "released").not("phone_number", "is", null).not("past_due_since", "is", null)
    .order("past_due_since", { ascending: true }).limit(limit);
  if (error) throw new Error(error.message);
  for (const line of overdue ?? []) {
    const stage = overdueNoticeStage(daysOverdue(line.past_due_since, now));
    if (stage <= Number(line.overdue_notice_stage ?? 0)) continue;
    const removalAt = lineFeeRemovalAt(line.past_due_since);
    const copy = overdueNoticeCopy(stage, { phoneNumber: line.phone_number, feeUsd: Number(line.monthly_fee_usd) || 5, removalAt, daysLeft: Math.max(0, Math.ceil((removalAt.getTime() - now.getTime()) / 86_400_000)) });
    const { to, firstName } = await recipientFor(db, line.account_id);
    if (to) {
      const result = await sendBrandedEmail({
        templateName: "generic", recipientEmail: to, includeUnsubscribe: false,
        idempotencyKey: `number-fee-${line.account_id}-${new Date(line.past_due_since).toISOString().slice(0, 10)}-stage${stage}`,
        templateData: { designKey: "billing-review", eyebrow: "Billing", heading: copy.heading, subject: copy.subject, preview: copy.subject, body: `Hi ${firstName},\n\n${copy.body}\n\nXellvio Support`, ctaText: "Add credit", ctaUrl: "https://www.xellvio.com/app/billing" },
      });
      if (!result.success) { console.error("[number fee notice]", result.reason); continue; }
    }
    // Recorded only while the fee is still unpaid, so a payment in between is never overwritten.
    await db.from("tenant_twilio_lines").update({ overdue_notice_stage: stage, last_overdue_notice_at: now.toISOString() })
      .eq("account_id", line.account_id).eq("billing_status", "past_due").eq("past_due_since", line.past_due_since);
    warned += 1;
  }

  const { data: removed } = await db.from("tenant_twilio_lines")
    .select("account_id,phone_number,removed_for_nonpayment_at")
    .not("removed_for_nonpayment_at", "is", null).is("removal_notified_at", null).limit(limit);
  for (const line of removed ?? []) {
    const { to, firstName } = await recipientFor(db, line.account_id);
    if (to) {
      const subject = `Your number ${line.phone_number} has been removed`;
      const result = await sendBrandedEmail({
        templateName: "generic", recipientEmail: to, includeUnsubscribe: false,
        idempotencyKey: `number-fee-removed-${line.account_id}-${new Date(line.removed_for_nonpayment_at).toISOString().slice(0, 10)}`,
        templateData: { designKey: "billing-review", eyebrow: "Billing", heading: "Your number has been removed", subject, preview: subject, body: `Hi ${firstName},\n\nThe monthly fee for ${line.phone_number} stayed unpaid for ${LINE_FEE_REMOVAL_DAYS} days, so the number has been removed from your account. It can no longer send or receive messages for your business.\n\nTo text US and Canada contacts again, add credit and get a new number.\n\nXellvio Support`, ctaText: "Get a new number", ctaUrl: "https://www.xellvio.com/app/setup-sms" },
      });
      if (!result.success) { console.error("[number fee removal notice]", result.reason); continue; }
    }
    await db.from("tenant_twilio_lines").update({ removal_notified_at: now.toISOString() })
      .eq("account_id", line.account_id).eq("removed_for_nonpayment_at", line.removed_for_nonpayment_at);
    removedNotices += 1;
  }
  return { warned, removedNotices };
}

import { shortPaymentCredit } from "./crypto-short-payment";

type ShortPayment = {
  id: string; account_id: string; status: string; credits: number; amount: number;
  currency: string; metadata: any;
};

/**
 * Credit a short ("partially_paid") crypto top-up for the share that arrived.
 * `record` must be the provider-verified payment record. Claims the pending
 * payment atomically so webhook and sweep can never credit it twice. Number
 * purchases are never part-settled. Returns the credited amount, or 0.
 */
export async function creditShortNowPayment(payment: ShortPayment, record: any, meta: Record<string, unknown>): Promise<number> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const purpose = (payment.metadata as any)?.purpose;
  const credited = purpose || payment.status !== "pending"
    ? 0
    : shortPaymentCredit({ credits: Number(payment.credits), due: Number(record?.pay_amount), received: Number(record?.actually_paid) });

  if (!(credited > 0)) {
    await db.from("payments").update({ metadata: meta }).eq("id", payment.id);
    return 0;
  }

  const { data: claimed, error } = await db
    .from("payments")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      credits: credited,
      admin_note: `Short payment: credited ${credited.toFixed(2)} of ${Number(payment.credits).toFixed(2)} (received ${record.actually_paid} of ${record.pay_amount} ${String(record.pay_currency ?? "").toUpperCase()})`,
      metadata: { ...meta, short_payment: { requested_credits: Number(payment.credits), credited } },
    })
    .eq("id", payment.id)
    .eq("status", "pending")
    .select("id");
  if (error) throw new Error(error.message);
  if (!claimed?.length) return 0;

  const { error: topErr } = await db.rpc("topup_account", {
    _account_id: payment.account_id,
    _amount: credited,
    _description: `NOWPayments ${payment.currency} ${credited.toFixed(2)} (short payment of ${Number(payment.amount).toFixed(2)})`,
  });
  if (topErr) {
    console.error("[np-short] credit failed after claim", payment.id, topErr.message);
    throw new Error(topErr.message);
  }
  try {
    const { notifyCryptoPaymentCredited } = await import("./nowpayments.functions");
    await notifyCryptoPaymentCredited({ ...payment, credits: credited, amount: credited, metadata: meta });
  } catch (e) {
    console.error("[np-short] notify failed", e);
  }
  return credited;
}

/**
 * A provider-verified refund: mark the payment refunded and remove the credits
 * it added, once, inside one database transaction (reverse_refunded_payment).
 */
export async function reverseRefundedNowPayment(paymentId: string, meta: Record<string, unknown>): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { error } = await db.rpc("reverse_refunded_payment", { _payment_id: paymentId, _note: "NOWPayments refunded" });
  if (error) throw new Error(error.message);
  await db.from("payments").update({ metadata: meta }).eq("id", paymentId);
}

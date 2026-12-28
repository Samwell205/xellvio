import { priceCustomTopUp } from "@/lib/custom-topup";
import { resolveBillingAccount } from "./billing-account.server";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const PAYSTACK_API = "https://api.paystack.co";

function paystackKey() {
  const k = process.env.PAYSTACK_SECRET_KEY;
  if (!k) throw new Error("Paystack is not configured");
  return k;
}

function siteOrigin(): string {
  return process.env.PUBLIC_SITE_URL || "https://xellvio.com";
}

/** List active packs — readable to any signed-in user. */
export const listCreditPacks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("credit_packs")
      .select("id,name,description,currency,price,credits,display_order,is_popular")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/** Read shared billing settings (payoneer details + default currency). */
export const getBillingSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("billing_settings").select("*").maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

/** Start a Paystack checkout for a pack. Returns the hosted authorization_url. */
export const initPaystackCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { packId: string }) => {
    if (!d?.packId) throw new Error("packId required");
    return d;
  })
  .handler(async ({ data, context }) => {
    const acting = await resolveBillingAccount(context.userId);
    const { data: pack, error: pErr } = await context.supabase
      .from("credit_packs")
      .select("id,name,currency,price,credits,is_active")
      .eq("id", data.packId)
      .maybeSingle();
    if (pErr) throw new Error(pErr.message);
    if (!pack || !pack.is_active) throw new Error("Pack not available");

    const { data: account } = await context.supabase
      .from("accounts")
      .select("contact_email,email,legal_business_name")
      .eq("id", acting.accountId)
      .maybeSingle();
    const email = account?.contact_email || account?.email;
    if (!email) throw new Error("Add a contact email to your account first");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: payment, error: payErr } = await supabaseAdmin
      .from("payments")
      .insert({
        account_id: acting.accountId,
        pack_id: pack.id,
        provider: "paystack",
        currency: pack.currency,
        amount: pack.price,
        credits: pack.credits,
        status: "pending",
        metadata: { payer_user_id: context.userId },
      })
      .select("id")
      .single();
    if (payErr) throw new Error(payErr.message);

    // Paystack merchants in NG can only charge NGN unless the account is
    // multi-currency enabled. For USD packs, convert to NGN using the
    // admin-configured FX rate while keeping the payment record in USD.
    let chargeCurrency = pack.currency as string;
    let chargeAmount = Number(pack.price);
    if (chargeCurrency === "USD") {
      const { data: settings } = await supabaseAdmin
        .from("billing_settings")
        .select("usd_to_ngn_rate")
        .maybeSingle();
      const rate = Number((settings as any)?.usd_to_ngn_rate ?? 1600);
      chargeCurrency = "NGN";
      chargeAmount = +(Number(pack.price) * rate).toFixed(2);
    }
    const amountSubunit = Math.round(chargeAmount * 100);
    const reference = `pmt_${payment.id.replace(/-/g, "")}`;
    const callback_url = `${siteOrigin()}/app/billing?ref=${reference}`;

    const res = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: amountSubunit,
        currency: chargeCurrency,
        reference,
        callback_url,
        metadata: {
          account_id: acting.accountId,
          payment_id: payment.id,
          pack_id: pack.id,
          pack_name: pack.name,
          original_currency: pack.currency,
          original_amount: pack.price,
        },
      }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json?.status) {
      await supabaseAdmin.from("payments").update({ status: "failed", admin_note: json?.message ?? "init failed" }).eq("id", payment.id);
      throw new Error(json?.message || `Paystack init failed (${res.status})`);
    }
    await supabaseAdmin.from("payments").update({ provider_reference: reference }).eq("id", payment.id);
    return { authorization_url: json.data.authorization_url as string, reference };
  });

/** Start a Paystack checkout for an arbitrary USD amount (custom credits). 1:1 USD→credits. */
export const initPaystackCheckoutCustom = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { amount: number }) => ({ amount: priceCustomTopUp(d?.amount).amountUsd }))
  .handler(async ({ data, context }) => {
    // Price and credits are always derived on the server (1 credit per USD).
    const priced = priceCustomTopUp(data.amount);
    const acting = await resolveBillingAccount(context.userId);
    const { data: account } = await context.supabase
      .from("accounts")
      .select("contact_email,email")
      .eq("id", acting.accountId)
      .maybeSingle();
    const email = account?.contact_email || account?.email;
    if (!email) throw new Error("Add a contact email to your account first");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: payment, error: payErr } = await supabaseAdmin
      .from("payments")
      .insert({
        account_id: acting.accountId,
        pack_id: null,
        provider: "paystack",
        currency: "USD",
        amount: priced.amountUsd,
        credits: priced.credits,
        status: "pending",
        metadata: { payer_user_id: context.userId, custom: true },
      })
      .select("id")
      .single();
    if (payErr) throw new Error(payErr.message);

    const { data: settings } = await supabaseAdmin
      .from("billing_settings")
      .select("usd_to_ngn_rate")
      .maybeSingle();
    const rate = Number((settings as any)?.usd_to_ngn_rate ?? 1600);
    const chargeAmount = +(priced.amountUsd * rate).toFixed(2);
    const amountSubunit = Math.round(chargeAmount * 100);
    const reference = `pmt_${payment.id.replace(/-/g, "")}`;
    const callback_url = `${siteOrigin()}/app/billing?ref=${reference}`;

    const res = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: amountSubunit,
        currency: "NGN",
        reference,
        callback_url,
        metadata: {
          account_id: acting.accountId,
          payment_id: payment.id,
          custom: true,
          original_currency: "USD",
          original_amount: priced.amountUsd,
        },
      }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json?.status) {
      await supabaseAdmin.from("payments").update({ status: "failed", admin_note: json?.message ?? "init failed" }).eq("id", payment.id);
      throw new Error(json?.message || `Paystack init failed (${res.status})`);
    }
    await supabaseAdmin.from("payments").update({ provider_reference: reference }).eq("id", payment.id);
    return { authorization_url: json.data.authorization_url as string, reference };
  });



/** Start a Paystack checkout to buy a pre-verified toll-free number.
 *  Charges a straight fee — the amount is NOT added to SMS credit balance.
 *  On successful payment the tenant is auto-assigned a number from the shared pool. */
export const initPaystackTfnCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const acting = await resolveBillingAccount(context.userId);
    const { data: account } = await context.supabase
      .from("accounts")
      .select("contact_email,email")
      .eq("id", acting.accountId)
      .maybeSingle();
    const email = account?.contact_email || account?.email;
    if (!email) throw new Error("Add a contact email to your account first");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Read the current toll-free buyer price ($50 by default).
    const { data: setting } = await supabaseAdmin
      .from("platform_settings")
      .select("value")
      .eq("key", "tfn_buyer_price_usd")
      .maybeSingle();
    const priceUsd = Number((setting as any)?.value ?? 50) || 50;

    // Refuse if no numbers are currently available.
    const { assertTfnCheckoutAvailable } = await import('./tfn-purchase.server');
    await assertTfnCheckoutAvailable(supabaseAdmin, acting.accountId);

    const { data: payment, error: payErr } = await supabaseAdmin
      .from("payments")
      .insert({
        account_id: acting.accountId,
        pack_id: null,
        provider: "paystack",
        currency: "USD",
        amount: priceUsd,
        credits: 0,
        status: "pending",
        metadata: { payer_user_id: context.userId, purpose: "tfn_purchase", price_usd: priceUsd },
      })
      .select("id")
      .single();
    if (payErr) throw new Error(payErr.message);

    const { data: settings } = await supabaseAdmin
      .from("billing_settings")
      .select("usd_to_ngn_rate")
      .maybeSingle();
    const rate = Number((settings as any)?.usd_to_ngn_rate ?? 1600);
    const chargeAmount = +(priceUsd * rate).toFixed(2);
    const amountSubunit = Math.round(chargeAmount * 100);
    const reference = `pmt_${payment.id.replace(/-/g, "")}`;
    const callback_url = `${siteOrigin()}/app/toll-free-verification?ref=${reference}`;

    const res = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
      method: "POST",
      headers: { Authorization: `Bearer ${paystackKey()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        amount: amountSubunit,
        currency: "NGN",
        reference,
        callback_url,
        metadata: {
          account_id: acting.accountId,
          payment_id: payment.id,
          purpose: "tfn_purchase",
          original_currency: "USD",
          original_amount: priceUsd,
        },
      }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json?.status) {
      await supabaseAdmin.from("payments").update({ status: "failed", admin_note: json?.message ?? "init failed" }).eq("id", payment.id);
      throw new Error(json?.message || `Paystack init failed (${res.status})`);
    }
    await supabaseAdmin.from("payments").update({ provider_reference: reference }).eq("id", payment.id);
    return { authorization_url: json.data.authorization_url as string, reference };
  });

/** Manually record a Payoneer payment (customer says they paid externally). */
export const submitPayoneerPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { packId: string; proofPath?: string; note?: string }) => {
    if (!d?.packId) throw new Error("packId required");
    return d;
  })
  .handler(async ({ data, context }) => {
    const acting = await resolveBillingAccount(context.userId);
    const { data: pack, error: pErr } = await context.supabase
      .from("credit_packs").select("id,currency,price,credits,is_active").eq("id", data.packId).maybeSingle();
    if (pErr) throw new Error(pErr.message);
    if (!pack || !pack.is_active) throw new Error("Pack not available");

    const { data: payment, error } = await context.supabase
      .from("payments")
      .insert({
        account_id: acting.accountId,
        pack_id: pack.id,
        provider: "payoneer",
        currency: pack.currency,
        amount: pack.price,
        credits: pack.credits,
        status: "pending",
        metadata: { payer_user_id: context.userId },
        proof_url: data.proofPath ?? null,
        customer_note: data.note ?? null,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: payment.id };
  });

/** Customer payment history. */
export const listMyPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const acting = await resolveBillingAccount(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("payments")
      .select("id,provider,currency,amount,credits,status,paid_at,created_at,admin_note,provider_reference,pack_id,metadata")
      .eq("account_id", acting.accountId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/** Verify a Paystack reference on demand (from callback page). */
export const verifyPaystack = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { reference: string }) => {
    if (!d?.reference) throw new Error("reference required");
    return d;
  })
  .handler(async ({ data, context }) => {
    const acting = await resolveBillingAccount(context.userId);
    // Only check references this business created, before contacting the payment service.
    {
      const { supabaseAdmin: ownDb } = await import("@/integrations/supabase/client.server");
      const { data: own } = await ownDb
        .from("payments")
        .select("id")
        .eq("provider_reference", String(data.reference).slice(0, 120))
        .eq("account_id", acting.accountId)
        .maybeSingle();
      if (!own) throw new Error("Reference does not belong to this account");
    }
    const res = await fetch(`${PAYSTACK_API}/transaction/verify/${encodeURIComponent(data.reference)}`, {
      headers: { Authorization: `Bearer ${paystackKey()}` },
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json?.status) throw new Error(json?.message || "Verify failed");
    const status = json.data?.status as string;
    const meta = json.data?.metadata ?? {};
    if (meta.account_id !== acting.accountId) throw new Error("Reference does not belong to this account");
    if (status === "success") {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const result = await creditFromPayment(supabaseAdmin, data.reference);
      if (result.ok) {
        const { notifyPaymentReceipt } = await import("./payment-receipt.server");
        await notifyPaymentReceipt(supabaseAdmin, data.reference, "bank/card");
      }
      return { status, ...result };
    }
    return { status };
  });

/**
 * Idempotently mark a payment paid.
 *
 * - Regular top-ups: call `topup_account` to add credits.
 * - TFN purchases (`metadata.purpose === 'tfn_purchase'`): auto-assign a
 *   pre-verified toll-free number. NEVER touches the credit balance.
 */
export async function creditFromPayment(supabaseAdmin: any, reference: string) {
  const { data: payment } = await supabaseAdmin
    .from("payments")
    .select("id,account_id,status,credits,currency,amount,pack_id,metadata")
    .eq("provider_reference", reference)
    .maybeSingle();
  if (!payment) return { ok: false, reason: "not_found" };
  if (payment.status === "paid") return { ok: true, already: true };

  const purpose = (payment.metadata as any)?.purpose;

  if (purpose === "tfn_purchase") {
    const { settleTfnPurchase } = await import('./tfn-purchase.server');
    const result = await settleTfnPurchase(supabaseAdmin, payment);
    if (result.reviewRequired) return { ok: false, reason: "assignment_needs_review", refund_pending: true };
    return { ok: true, already: result.alreadyPaid, tfn_assigned: result.assigned };
  }

  const { error: creditError } = await supabaseAdmin.rpc("topup_account", {
    _account_id: payment.account_id,
    _amount: payment.credits,
    _description: `Paystack ${payment.currency} ${payment.amount} — ${reference}`,
  });
  if (creditError) throw new Error("Payment received but credits could not be applied. Please contact support.");
  const { error: paidError } = await supabaseAdmin
    .from("payments")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", payment.id);
  if (paidError) throw new Error("Payment status could not be recorded. Please contact support.");
  return { ok: true };
}


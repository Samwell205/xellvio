import { createHmac, timingSafeEqual } from "node:crypto";
import { WHOP_ACCOUNT_ID, WHOP_API_VERSION, WHOP_REFERENCE, isNigerianBusinessAddress, isPaidWhopOrder, matchesWhopOrder, whopPaymentSchema } from "./whop-payment";

export function whopConfigured(): boolean {
  return !!(process.env["UDC_WHOP_API_KEY"] && process.env["LOVABLE_API_KEY"] && process.env["WHOP_WEBHOOK_SECRET"]);
}

/**
 * Nigeria rule: a Nigerian business address always blocks; otherwise the visitor's
 * current country decides, falling back to the last recorded one when it is unknown.
 * The signup country is never used, so an account is not blocked permanently.
 */
export async function whopCountryAllowed(accountId: string, currentCountry?: string | null): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("accounts")
    .select("business_address,last_seen_country").eq("id", accountId).maybeSingle();
  if (error) throw new Error("Could not confirm payment availability.");
  if (isNigerianBusinessAddress(data?.business_address)) return false;
  return !isNigerianBusinessAddress(currentCountry?.trim() ? currentCountry : data?.last_seen_country);
}

/** Country of the current request, or null when it cannot be determined. */
export async function whopRequestCountry(headers: Headers | undefined): Promise<string | null> {
  if (!headers) return null;
  const { geoFromHeaders, enrichGeo } = await import("./geo.server");
  return (await enrichGeo(geoFromHeaders(headers))).country;
}

export async function whopApi(path: string, body?: object): Promise<unknown> {
  const apiKey = process.env["UDC_WHOP_API_KEY"];
  const gatewayKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey || !gatewayKey) throw new Error("International payments are not connected yet.");
  const response = await fetch(`https://connector-gateway.lovable.dev/udc_whop${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${gatewayKey}`,
      "X-Connection-Api-Key": apiKey,
      "Api-Version-Date": WHOP_API_VERSION,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15_000),
    redirect: "manual",
  });
  if (!response.ok) {
    // The body can contain payment credentials; never log it verbatim.
    console.error("Whop request failed", { status: response.status, path });
    throw new Error(`International payment service could not complete the request (${response.status}). Please try another payment method.`);
  }
  return response.json();
}

export function verifyWhopSignature(body: string, headers: Headers, secret: string, now = Date.now()): boolean {
  const id = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  if (!id || !timestamp || !/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  // Whop uses the entire UTF-8 ws_ secret, not a base64-decoded key.
  const expected = createHmac("sha256", secret).update(`${id}.${timestamp}.${body}`).digest();
  return (headers.get("webhook-signature") ?? "").split(/\s+/).some((entry) => {
    const [version, raw] = entry.split(",");
    if (version !== "v1" || !raw) return false;
    const signature = Buffer.from(raw, "base64");
    return signature.length === expected.length && timingSafeEqual(signature, expected);
  });
}

export async function readWhopBody(request: Request): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let size = 0;
  let body = "";
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > 262_144) {
        await reader.cancel();
        throw new Error("Payload too large");
      }
      body += decoder.decode(next.value, { stream: true });
    }
    return body + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

/** Only signed notifications may invoke this; always re-read payment truth. */
export async function settleWhopPayment(transactionId: string, reference: string): Promise<void> {
  if (!/^pay_[A-Za-z0-9]+$/.test(transactionId) || !WHOP_REFERENCE.test(reference)) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order, error } = await supabaseAdmin.from("payments")
    .select("id,account_id,amount,status,metadata").eq("provider", "whop")
    .eq("provider_reference", reference).maybeSingle();
  if (error) throw new Error("Payment lookup failed");
  if (!order) return;
  const checkoutId = (order.metadata as Record<string, unknown> | null)?.["whop_checkout_id"];
  // This may be a webhook racing the checkout save: ask Whop to retry.
  if (typeof checkoutId !== "string") throw new Error("Checkout save still pending");
  const tx = whopPaymentSchema.parse(await whopApi(`/payments/${transactionId}`));
  const match = { reference, accountId: order.account_id, amount: Number(order.amount), checkoutId };
  if (!matchesWhopOrder(tx, match)) return;
  if (tx.id !== transactionId || tx.account_id !== WHOP_ACCOUNT_ID) return;
  if (!isPaidWhopOrder(tx, match)) {
    if (tx.status === "void" || tx.status === "uncollectible") {
      const { error: updateError } = await supabaseAdmin.from("payments").update({ status: "failed", admin_note: "International payment was not completed." })
        .eq("id", order.id).eq("status", "pending");
      if (updateError) throw new Error("Payment status update failed");
    }
    return;
  }
  const { data: credited, error: creditError } = await supabaseAdmin.rpc("settle_whop_topup", {
    _payment_id: order.id, _reference: reference, _transaction_id: transactionId,
    _amount: Number(order.amount), _checkout_id: checkoutId,
  });
  if (creditError) throw new Error("Payment credit could not be saved");
  if (credited) {
    const { notifyPaymentReceipt } = await import("./payment-receipt.server");
    await notifyPaymentReceipt(supabaseAdmin, reference, "card").catch(() => {
      console.error("Whop payment receipt notification failed");
    });
  }
}
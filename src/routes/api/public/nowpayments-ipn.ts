import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";

// NOWPayments IPN signature: HMAC-SHA512 of the JSON body with KEYS SORTED ALPHABETICALLY
// using the IPN secret. Header: x-nowpayments-sig
function sortedStringify(obj: any): string {
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) return JSON.stringify(obj);
  const keys = Object.keys(obj).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + sortedStringify(obj[k])).join(",") + "}";
}

export const Route = createFileRoute("/api/public/nowpayments-ipn")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.NOWPAYMENTS_IPN_SECRET;
        if (!secret) return new Response("IPN secret not configured", { status: 500 });

        const signature = request.headers.get("x-nowpayments-sig") ?? "";
        const raw = await request.text();
        let payload: any;
        try { payload = JSON.parse(raw); } catch { return new Response("Bad JSON", { status: 400 }); }

        const expected = createHmac("sha512", secret).update(sortedStringify(payload)).digest("hex");
        const sigBuf = Buffer.from(signature, "hex");
        const expBuf = Buffer.from(expected, "hex");
        if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
          // Signature mismatch: don't trust the body, but re-fetch the payment
          // straight from NOWPayments and use that authoritative record instead.
          const apiKey = process.env.NOWPAYMENTS_API_KEY;
          const pid = payload?.payment_id;
          if (!apiKey || !pid || !/^\d{1,20}$/.test(String(pid)) || !/^npm_[0-9a-f]{32}$/.test(String(payload?.order_id ?? ""))) {
            return new Response("Invalid signature", { status: 401 });
          }
          // Only look a payment up with the provider when it names one of our own
          // open orders, so an unsigned request cannot trigger arbitrary lookups.
          {
            const { supabaseAdmin: lookupDb } = await import("@/integrations/supabase/client.server");
            const { data: known } = await lookupDb
              .from("payments")
              .select("id")
              .eq("provider", "nowpayments")
              .eq("provider_reference", String(payload.order_id))
              .in("status", ["pending", "paid"])
              .maybeSingle();
            if (!known) return new Response("Invalid signature", { status: 401 });
          }
          const r = await fetch(`https://api.nowpayments.io/v1/payment/${encodeURIComponent(String(pid))}`, {
            headers: { "x-api-key": apiKey },
          });
          const verified: any = await r.json().catch(() => null);
          if (!r.ok || !verified?.payment_id || String(verified.order_id ?? "") !== String(payload.order_id ?? "")) {
            console.error("[np-ipn] invalid signature and API verification failed", pid);
            return new Response("Invalid signature", { status: 401 });
          }
          payload = verified;
        }

        const status = String(payload.payment_status ?? "").toLowerCase();
        const orderId = String(payload.order_id ?? "");
        const txHash = (payload.outcome?.hash ?? payload.payin_hash ?? payload.pay_hash ?? null) as string | null;
        if (!orderId) return new Response("Missing order_id", { status: 400 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: payment } = await supabaseAdmin
          .from("payments")
          .select("id,account_id,status,credits,amount,currency,metadata")
          .eq("provider_reference", orderId)
          .maybeSingle();
        if (!payment) return new Response("Unknown order", { status: 404 });

        // Always record latest IPN snapshot for auditing
        const meta = { ...(payment.metadata as any), last_ipn: payload, tx_hash: txHash };

        if (status === "finished" || status === "confirmed") {
          // Auto-credit if tx hash is unique (or absent — still safe via payment.status check)
          if (txHash) {
            const { data: dupe } = await supabaseAdmin
              .from("payments")
              .select("id")
              .neq("id", payment.id)
              .eq("status", "paid")
              .contains("metadata", { tx_hash: txHash })
              .maybeSingle();
            if (dupe) {
              await supabaseAdmin
                .from("payments")
                .update({ status: "failed", admin_note: `Duplicate tx hash ${txHash}`, metadata: meta })
                .eq("id", payment.id);
              return new Response("Duplicate tx hash", { status: 200 });
            }
          }
          if (payment.status !== "paid") {
            const purpose = (payment.metadata as any)?.purpose;
            if (purpose === "tfn_purchase") {
              const { settleTfnPurchase } = await import("@/lib/tfn-purchase.server");
              await settleTfnPurchase(supabaseAdmin, payment, meta);
            } else {
              await supabaseAdmin.rpc("topup_account", {
                _account_id: payment.account_id,
                _amount: payment.credits,
                _description: `NOWPayments ${payment.currency} ${payment.amount} — ${orderId}`,
              });
              await supabaseAdmin
                .from("payments")
                .update({ status: "paid", paid_at: new Date().toISOString(), metadata: meta })
                .eq("id", payment.id);
              try {
                const { notifyCryptoPaymentCredited } = await import("@/lib/nowpayments.functions");
                await notifyCryptoPaymentCredited({ ...payment, metadata: meta });
              } catch (e) {
                console.error("[np-ipn] notify failed", e);
              }
            }
          }

        } else if (status === "refunded") {
          // The provider returned the money: take the credits back once (never below zero).
          const { reverseRefundedNowPayment } = await import("@/lib/nowpayments-short.server");
          await reverseRefundedNowPayment(payment.id, meta);
        } else if (status === "failed" || status === "expired") {
          await supabaseAdmin
            .from("payments")
            .update({ status: "failed", admin_note: `NOWPayments ${status}`, metadata: meta })
            .eq("id", payment.id)
            .neq("status", "paid");
        } else if (status === "partially_paid") {
          // Owner rule: a short top-up is credited for the share that arrived.
          const { creditShortNowPayment } = await import("@/lib/nowpayments-short.server");
          await creditShortNowPayment(payment as any, payload, meta);
        } else {
          // waiting / sending / confirming — just snapshot
          await supabaseAdmin.from("payments").update({ metadata: meta }).eq("id", payment.id);
        }

        return new Response("ok");
      },
    },
  },
});

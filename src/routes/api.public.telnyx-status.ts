// Telnyx webhook — handles BOTH delivery events and inbound messages.
// Telnyx delivers every event for a Messaging Profile to the same Webhook URL,
// differentiated by data.event_type:
//   message.sent            → provider accepted
//   message.finalized       → terminal (delivered / delivery_failed / sending_failed)
//   message.received        → inbound SMS from a subscriber
//
// Point BOTH "Webhook URL" and "Webhook Failover URL" in the Telnyx portal at
// this endpoint. Signatures are verified with TELNYX_PUBLIC_KEY (Ed25519).

import { createFileRoute } from "@tanstack/react-router";
import { verify as verifyEd25519 } from "crypto";
import { webhookPublicKeys } from "@/lib/telnyx-webhook-key.server";
import { usesSecondaryConnection } from "@/lib/telnyx-connection";

const STOP_WORDS = ["STOP", "UNSUBSCRIBE", "CANCEL", "END", "QUIT", "STOPALL"];
const RESUB_WORDS = ["START", "UNSTOP", "YES"];

function mapVerificationStatus(raw: string | null | undefined): "submitted" | "in_review" | "verified" | "rejected" {
  const value = (raw ?? "").toLowerCase().replace(/[_-]+/g, " ").trim();
  if (value.includes("verified") || value.includes("approved")) return "verified";
  if (value.includes("rejected") || value.includes("denied") || value.includes("cancelled") || value.includes("canceled")) return "rejected";
  if (value.includes("review") || value.includes("progress") || value.includes("pending") || value.includes("waiting")) return "in_review";
  return "submitted";
}

function pickText(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value !== "string") continue;
    const normalized = value.trim();
    if (normalized) return normalized;
  }
  return null;
}

function verifyTelnyxSignature(rawBody: string, signature: string | null, timestamp: string | null, publicKeyBase64: string): boolean {
  if (!signature || !timestamp) return false;
  try {
    const payload = `${timestamp}|${rawBody}`;
    const rawKey = Buffer.from(publicKeyBase64, "base64");
    if (rawKey.length !== 32) return false;
    const der = Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), rawKey]);
    const sigBuf = Buffer.from(signature, "base64");
    return verifyEd25519(null, Buffer.from(payload), { key: der, format: "der", type: "spki" }, sigBuf);
  } catch {
    return false;
  }
}

async function handleInbound(payload: any) {
  const { handleTelnyxInboundMessage } = await import("@/lib/telnyx-inbound-routing.server");
  await handleTelnyxInboundMessage(payload);
}

// Per-instance throttle so a burst of receipts writes the hold once a minute.
let fundsHoldArmedAt = 0;

export async function handleStatus(payload: any) {
  const evtType: string = payload?.data?.event_type ?? "";
  const p = payload?.data?.payload ?? {};
  const providerId: string | null = p?.id ?? null;
  if (!providerId) return;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { mapTelnyxStatus } = await import("@/lib/telnyx.server");

  const first = Array.isArray(p?.to) ? p.to[0] : null;
  const rawStatus: string = first?.status ?? p?.status ?? evtType.split(".")[1] ?? "";
  const errCode = first?.errors?.[0]?.code ?? p?.errors?.[0]?.code ?? null;

  const status = mapTelnyxStatus(rawStatus);
  const finalStatus = status === "sent" && errCode ? "undelivered" : status;
  const update: any = { status: finalStatus };
  if (finalStatus === "delivered") update.delivered_at = new Date().toISOString();
  if (errCode) update.error_code = String(errCode);
  const errDetail = first?.errors?.[0]?.detail ?? first?.errors?.[0]?.title ?? p?.errors?.[0]?.detail ?? p?.errors?.[0]?.title ?? null;
  if (errDetail) update.failure_reason = String(errDetail).slice(0, 500);
  if (finalStatus === "delivery_unconfirmed" && !errDetail) {
    update.failure_reason = "Carrier finalized the message without a delivery confirmation.";
  }

  const { data: msg } = await supabaseAdmin
    .from("messages")
    .select("id,status,campaign_id,campaigns!inner(account_id)")
    .eq("provider_message_id", providerId)
    .maybeSingle();
  if (!msg) return;
  const terminal = ["delivered", "delivery_unconfirmed", "undelivered", "failed"];
  const nonTerminal = ["queued", "sending", "sent"];
  if (terminal.includes(msg.status) && nonTerminal.includes(finalStatus)) {
    await supabaseAdmin
      .from("events")
      .insert({ message_id: msg.id, type: `status:ignored:${finalStatus}`, payload });
    return;
  }
  // Conditional write: a late "sent" receipt racing a final one must never
  // overwrite a delivered/failed status recorded in between.
  let write = supabaseAdmin.from("messages").update(update).eq("id", msg.id);
  if (nonTerminal.includes(finalStatus)) write = write.in("status", nonTerminal);
  await write;
  await supabaseAdmin.from("message_send_attempts").update({
    provider_status: finalStatus,
    error_code: errCode ? String(errCode) : null,
    failure_reason: errDetail ? String(errDetail).slice(0, 500) : update.failure_reason ?? null,
    finalized_at: terminal.includes(finalStatus) ? new Date().toISOString() : null,
  }).eq("message_id", msg.id).eq("provider_message_id", providerId);
  await supabaseAdmin
    .from("events")
    .insert({ message_id: msg.id, type: `status:${finalStatus}`, payload });

  // A receipt saying the carrier account was suspended / out of funds arrives
  // after the request was accepted, so the send path never sees it. Arm the
  // same hold here so dispatch stops instead of failing the rest of the list.
  if (errCode) {
    const { isCarrierFundsError } = await import("@/lib/carrier-funds-guard");
    if (isCarrierFundsError(String(errCode)) && Date.now() - fundsHoldArmedAt > 60_000) {
      fundsHoldArmedAt = Date.now();
      await supabaseAdmin.from("platform_settings")
        .upsert({ key: "carrier_funds_hold_at", value: new Date().toISOString() as any }, { onConflict: "key" })
        .then(({ error }) => { if (error) console.error("[status] failed to arm carrier funds hold", error); });
    }
  }

  // Carrier spam gate: feed this signature-verified final receipt into the
  // enrolled campaign's monitor AFTER the final evidence above is recorded.
  // The SQL matches the message's CURRENT provider id exactly, dedupes
  // replays, and atomically pauses + records the incident when the spam
  // threshold is met. Unenrolled (pre-rollout) campaigns are ignored by the
  // RPC, so they can never receive a retroactive notice. A gate error throws
  // so Telnyx redelivers; the whole handler is idempotent.
  if (evtType === "message.finalized" && terminal.includes(finalStatus) && msg.campaign_id) {
    const { recordSpamGateReceipt } = await import("@/lib/carrier-spam-guard.server");
    const gate = await recordSpamGateReceipt(supabaseAdmin, {
      campaignId: String(msg.campaign_id),
      messageId: String(msg.id),
      providerMessageId: providerId,
      errorCode: errCode ? String(errCode) : null,
      providerStatus: finalStatus,
      finalizedAt: new Date().toISOString(),
    });
    if (!gate.ok) throw new Error(`spam-gate receipt failed: ${gate.error}`);
  }

  const accountId = (msg as any).campaigns?.account_id as string | undefined;
  if (accountId && ["sent", "delivered", "delivery_unconfirmed", "undelivered", "failed"].includes(finalStatus)) {
    const { enqueueTenantWebhook } = await import("@/lib/tenant-api.server");
    const eventType = finalStatus === "undelivered" ? "message.failed" : `message.${finalStatus}`;
    if (["message.sent", "message.delivered", "message.delivery_unconfirmed", "message.failed"].includes(eventType)) {
      await enqueueTenantWebhook(accountId, eventType as any, msg.id, {
        message_id: msg.id,
        status: finalStatus,
        error_code: errCode ? String(errCode) : null,
        failure_reason: errDetail ? String(errDetail).slice(0, 500) : update.failure_reason ?? null,
      });
    }
  }

  // 40314 = messaging disabled on the whole carrier account. Stop sending
  // platform-wide instead of burning the rest of every running campaign.
  // No automatic refunds — the owner decides refunds manually.
  if (String(errCode ?? "") === "40314") {
    await supabaseAdmin
      .from("platform_settings")
      .upsert(
        { key: usesSecondaryConnection(p.messaging_profile_id) ? "carrier_secondary_messaging_hold_at" : "carrier_messaging_hold_at", value: new Date().toISOString() as any, updated_at: new Date().toISOString() },
        { onConflict: "key" },
      );
  }
}

async function handleTollfreeVerification(payload: any): Promise<boolean> {
  const evtType: string = payload?.data?.event_type ?? "";
  const p = payload?.data?.payload ?? payload?.data ?? {};
  const isVerificationEvent =
    evtType.toLowerCase().includes("verification") ||
    typeof p?.verificationStatus === "string" ||
    Array.isArray(p?.phoneNumbers);
  if (!isVerificationEvent) return false;

  const verificationId: string | null = pickText(p?.id, p?.verification_id, p?.verificationSid);
  if (!verificationId) return true;

  const rawStatus = pickText(p?.verificationStatus, p?.verification_status, p?.status, p?.requestStatus, p?.request_status);
  const reason = pickText(
    p?.reason,
    p?.rejectionReason,
    p?.rejection_reason,
    p?.statusReason,
    p?.status_reason,
    p?.customerMessage,
    p?.customer_message,
  );
  const status = mapVerificationStatus(rawStatus);
  const nowIso = new Date().toISOString();
  const assetPatch: any = {
    verification_status: status,
    rejection_reason: reason,
    friendly_rejection_reason: reason,
    last_synced_at: nowIso,
  };
  if (status === "in_review") assetPatch.in_review_at = nowIso;
  if (status === "verified") {
    assetPatch.verified_at = nowIso;
    assetPatch.rejected_at = null;
  }
  if (status === "rejected") assetPatch.rejected_at = nowIso;

  const verifierStatus = status === "verified" ? "verified" : status === "rejected" ? "rejected" : "pending_verification";
  const verifierPatch: any = { status: verifierStatus, rejection_reason: reason };
  if (status === "in_review") verifierPatch.in_review_at = nowIso;
  if (verifierStatus === "verified") verifierPatch.verified_at = nowIso;
  if (verifierStatus === "rejected") verifierPatch.rejected_at = nowIso;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await Promise.all([
    supabaseAdmin.from("sender_assets").update(assetPatch).eq("telnyx_verification_id", verificationId),
    supabaseAdmin.from("verifier_tfns").update(verifierPatch).eq("telnyx_verification_id", verificationId),
  ]);
  return true;
}

export const Route = createFileRoute("/api/public/telnyx-status")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        const sig = request.headers.get("telnyx-signature-ed25519");
        const ts = request.headers.get("telnyx-timestamp");
        const pubs = webhookPublicKeys(raw);

        // Fail closed: without any trusted signing key every request is unauthenticated.
        if (!pubs.length) {
          console.error("[telnyx-webhook] no Telnyx public key configured — rejecting webhook");
          return new Response("Webhook verification unavailable", { status: 401 });
        }
        if (!pubs.some((pub) => verifyTelnyxSignature(raw, sig, ts, pub))) {
          return new Response("Invalid signature", { status: 401 });
        }

        let payload: any = {};
        try {
          payload = raw ? JSON.parse(raw) : {};
        } catch {
          return new Response("bad body", { status: 400 });
        }

        const evtType: string = payload?.data?.event_type ?? "";
        try {
          if (evtType === "message.received") {
            await handleInbound(payload);
          } else if (await handleTollfreeVerification(payload)) {
            // Toll-free verification status/reason was saved above.
          } else {
            await handleStatus(payload);
          }
        } catch (err) {
          console.error("[telnyx-webhook] handler error", { evtType, err });
          return new Response("error", { status: 500 });
        }

        return new Response("ok");
      },
    },
  },
});

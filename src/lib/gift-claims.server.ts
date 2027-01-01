import * as React from "react";
import {
  GIFT_CAMPAIGN, GIFT_TOKEN, adminStatusAllowed, giftUrl, safeTrackingUrl, giftDashboardNotice,
  type GiftClaimInput, type GiftStatus,
} from "./gift-claims";

const COLUMNS =
  "id, account_id, recipient_email, first_name, display_name, token, status, invite_sent_at, claimed_at, full_name, custom_name, shirt_size, shirt_color, address_line1, address_line2, city, region, postal_code, country, phone, carrier, tracking_number, tracking_url, admin_notes, shipped_at, delivered_at, created_at";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function readMyGiftNotice(userId: string) {
  const { resolveActingAccount } = await import("./acting-account.server");
  const acting = await resolveActingAccount(userId);
  if (!acting.isOwner) return null;
  const db = await admin();
  const { data, error } = await db.from("gift_claims")
    .select("account_id,campaign,token,first_name,status,claimed_at")
    .eq("account_id", acting.accountId).eq("campaign", GIFT_CAMPAIGN).maybeSingle();
  if (error) throw new Error("Could not load your gift notice.");
  return giftDashboardNotice(data, acting.accountId, acting.isOwner);
}

export type GiftInviteView = {
  firstName: string;
  displayName: string;
  claimed: boolean;
  status: GiftStatus;
  customName: string | null;
  shirtSize: string | null;
  shirtColor: string | null;
  city: string | null;
  country: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
};

/** The private link is the only credential: only what its holder needs is returned, never the full address or phone. */
export async function readGiftInvite(token: string): Promise<GiftInviteView | null> {
  if (!GIFT_TOKEN.test(token)) return null;
  const db = await admin();
  const { data: r } = await db.from("gift_claims").select(COLUMNS).eq("token", token).maybeSingle();
  if (!r) return null;
  return {
    firstName: r.first_name,
    displayName: r.display_name,
    claimed: r.claimed_at !== null,
    status: r.status as GiftStatus,
    customName: r.custom_name,
    shirtSize: r.shirt_size,
    shirtColor: r.shirt_color,
    city: r.city,
    country: r.country,
    carrier: r.carrier,
    trackingNumber: r.tracking_number,
    trackingUrl: r.tracking_url,
  };
}

export type GiftClaimResult = { ok: true } | { ok: false; reason: "not_found" | "already_claimed" };

export async function submitGiftClaim(token: string, input: GiftClaimInput): Promise<GiftClaimResult> {
  if (!GIFT_TOKEN.test(token)) return { ok: false, reason: "not_found" };
  const db = await admin();
  const now = new Date().toISOString();
  // The "not yet claimed" condition is part of the write itself, so two submissions can never both succeed.
  const { data: row, error } = await db
    .from("gift_claims")
    .update({
      status: "claimed",
      claimed_at: now,
      updated_at: now,
      full_name: input.fullName,
      custom_name: input.customName,
      shirt_size: input.shirtSize,
      shirt_color: input.shirtColor,
      address_line1: input.addressLine1,
      address_line2: input.addressLine2 || null,
      city: input.city,
      region: input.region,
      postal_code: input.postalCode,
      country: input.country,
      phone: input.phone,
    })
    .eq("token", token)
    .is("claimed_at", null)
    .select("id, recipient_email, first_name, display_name")
    .maybeSingle();
  if (error) throw new Error("Could not save your gift details. Please try again.");
  if (!row) {
    const { data: existing } = await db.from("gift_claims").select("id").eq("token", token).maybeSingle();
    return { ok: false, reason: existing ? "already_claimed" : "not_found" };
  }

  try {
    const { sendBrandedEmail } = await import("@/lib/email/send-internal.server");
    await sendBrandedEmail({
      templateName: "gift-claim-confirmation",
      recipientEmail: row.recipient_email,
      idempotencyKey: `gift-claim-confirm-${row.id}`,
      templateData: confirmationData(row.first_name, input, token),
    });
  } catch (e) {
    console.error("[gift] confirmation email failed", e);
  }
  try {
    const { sendAdminPush } = await import("@/lib/admin-push.server");
    await sendAdminPush({ title: "Gift claimed", body: `${row.display_name} claimed their appreciation gift.`, url: "/admin/gifts", tag: `gift-${row.id}` });
  } catch (e) {
    console.error("[gift] admin alert failed", e);
  }
  return { ok: true };
}

function confirmationData(firstName: string, c: GiftClaimInput, token: string) {
  return {
    firstName,
    fullName: c.fullName,
    customName: c.customName,
    shirt: `${c.shirtColor}, size ${c.shirtSize}`,
    address: [c.addressLine1, c.addressLine2, c.city, `${c.region} ${c.postalCode}`.trim(), c.country].filter(Boolean).join(", "),
    phone: c.phone,
    giftUrl: giftUrl(token),
  };
}

/* ---------- admin ---------- */

export async function listGifts() {
  const db = await admin();
  const { data, error } = await db.from("gift_claims").select(COLUMNS).eq("campaign", GIFT_CAMPAIGN).order("created_at", { ascending: true });
  if (error) throw new Error("Could not load gift requests.");
  return (data ?? []).map((r) => ({ ...r, status: r.status as GiftStatus, link: giftUrl(r.token) }));
}

export async function addGiftRecipient(email: string): Promise<{ ok: boolean; message: string }> {
  const db = await admin();
  const { data: acct } = await db.from("accounts").select("id, email, full_name, legal_business_name").ilike("email", email.trim()).maybeSingle();
  if (!acct?.email) return { ok: false, message: "No business uses that email address." };
  const full = (acct.full_name ?? "").trim();
  const first = full.split(/\s+/)[0] || "there";
  const { error } = await db.from("gift_claims").insert({
    account_id: acct.id,
    recipient_email: acct.email.toLowerCase(),
    first_name: first,
    display_name: (acct.legal_business_name ?? "").trim() || full || acct.email,
  });
  if (error) return { ok: false, message: error.code === "23505" ? "That customer already has a gift link." : "Could not add that customer." };
  return { ok: true, message: "Customer added with a private gift link. No email was sent." };
}

export async function updateGift(input: {
  id: string; status: GiftStatus; carrier: string; trackingNumber: string; trackingUrl: string; adminNotes: string;
}): Promise<{ ok: boolean; message: string }> {
  const db = await admin();
  const { data: row } = await db.from("gift_claims").select("id, claimed_at, shipped_at, delivered_at").eq("id", input.id).maybeSingle();
  if (!row) return { ok: false, message: "Gift request not found." };
  if (!adminStatusAllowed(row.claimed_at !== null, input.status)) {
    return { ok: false, message: row.claimed_at ? "A claimed gift cannot go back to awaiting claim." : "Delivery progress starts once the customer has claimed the gift." };
  }
  const trackingUrl = safeTrackingUrl(input.trackingUrl);
  if (input.trackingUrl.trim() && !trackingUrl) return { ok: false, message: "The tracking link must start with https://" };
  const now = new Date().toISOString();
  const reached = (s: GiftStatus) => input.status === s || (s === "shipped" && input.status === "delivered");
  const { error } = await db.from("gift_claims").update({
    status: input.status,
    carrier: input.carrier.trim() || null,
    tracking_number: input.trackingNumber.trim() || null,
    tracking_url: trackingUrl,
    admin_notes: input.adminNotes.trim() || null,
    shipped_at: reached("shipped") ? row.shipped_at ?? now : null,
    delivered_at: reached("delivered") ? row.delivered_at ?? now : null,
    updated_at: now,
  }).eq("id", input.id);
  if (error) return { ok: false, message: "Could not save the changes." };
  return { ok: true, message: "Gift request updated." };
}

/** Sends the invitation to one customer, once. Only an administrator's explicit action calls this. */
export async function sendGiftInvite(id: string): Promise<{ ok: boolean; message: string }> {
  const db = await admin();
  const { data: row } = await db.from("gift_claims").select("id, recipient_email, first_name, token, claimed_at, invite_sent_at").eq("id", id).maybeSingle();
  if (!row) return { ok: false, message: "Gift request not found." };
  if (row.claimed_at) return { ok: false, message: "This customer has already claimed their gift." };
  if (row.invite_sent_at) return { ok: false, message: "The invitation was already sent to this customer." };
  const { data: claimed } = await db.from("gift_claims").update({ invite_sent_at: new Date().toISOString() })
    .eq("id", id).is("invite_sent_at", null).select("id").maybeSingle();
  if (!claimed) return { ok: false, message: "The invitation was already sent to this customer." };
  const { sendBrandedEmail } = await import("@/lib/email/send-internal.server");
  const res = await sendBrandedEmail({
    templateName: "gift-invitation",
    recipientEmail: row.recipient_email,
    // The conditional write above already allows one send; a per-attempt key lets a failed attempt be retried for real.
    idempotencyKey: `gift-invite-${row.id}-${Date.now()}`,
    templateData: { firstName: row.first_name, giftUrl: giftUrl(row.token) },
  });
  if (!res.success) {
    await db.from("gift_claims").update({ invite_sent_at: null }).eq("id", id);
    return { ok: false, message: res.reason === "suppressed" ? "This customer has unsubscribed from Xellvio emails — share the link with them directly." : "The invitation could not be sent. Nothing was emailed." };
  }
  return { ok: true, message: `Invitation sent to ${row.recipient_email}.` };
}

/** Exact HTML of either email for one customer, for review before anything is sent. */
export async function previewGiftEmail(id: string, kind: "invitation" | "confirmation"): Promise<{ subject: string; html: string } | null> {
  const db = await admin();
  const { data: r } = await db.from("gift_claims").select(COLUMNS).eq("id", id).maybeSingle();
  if (!r) return null;
  const { render } = await import("@react-email/components");
  const { TEMPLATES } = await import("@/lib/email-templates/registry");
  const name = kind === "invitation" ? "gift-invitation" : "gift-claim-confirmation";
  const template = TEMPLATES[name];
  if (!template) return null;
  const data = kind === "invitation"
    ? { firstName: r.first_name, giftUrl: giftUrl(r.token) }
    : r.claimed_at
      ? {
          firstName: r.first_name, fullName: r.full_name, customName: r.custom_name,
          shirt: `${r.shirt_color}, size ${r.shirt_size}`,
          address: [r.address_line1, r.address_line2, r.city, `${r.region ?? ""} ${r.postal_code ?? ""}`.trim(), r.country].filter(Boolean).join(", "),
          phone: r.phone, giftUrl: giftUrl(r.token),
        }
      : { ...(template.previewData ?? {}), firstName: r.first_name, giftUrl: giftUrl(r.token) };
  const html = await render(React.createElement(template.component, data));
  const subject = typeof template.subject === "function" ? template.subject(data) : template.subject;
  return { subject, html };
}

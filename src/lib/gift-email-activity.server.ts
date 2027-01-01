import { z } from "zod";
import { giftEmailActivityLabel, matchingGiftEmail } from "./gift-email-activity";

const emailSchema = z.object({ id: z.string(), to: z.array(z.string()), subject: z.string(), created_at: z.string(), last_event: z.string() });

async function emailApi(path: string) {
  const key = process.env["RESEND_API_KEY"], gatewayKey = process.env["LOVABLE_API_KEY"];
  if (!key || !gatewayKey) throw new Error("Email activity is unavailable.");
  const response = await fetch(`https://connector-gateway.lovable.dev/resend${path}`, {
    headers: { Authorization: `Bearer ${gatewayKey}`, "X-Connection-Api-Key": key },
    signal: AbortSignal.timeout(8000), redirect: "manual",
  });
  if (!response.ok) {
    console.error("[gift-email] activity lookup failed", response.status, (await response.text()).slice(0, 500));
    throw new Error("Email activity is temporarily unavailable.");
  }
  return response.json();
}

export async function readGiftEmailActivity(id: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: row, error } = await db.from("gift_claims")
    .select("invitation_email_id,invitation_open_tracking,recipient_email,invite_sent_at")
    .eq("id", id).maybeSingle();
  if (error || !row) throw new Error("Gift invitation not found.");
  if (!row.invite_sent_at) return { delivery: "Invitation not sent", open: "Not sent" };
  let emailId = row.invitation_email_id;
  if (!emailId) {
    const recent = z.object({ data: z.array(emailSchema).max(100) }).parse(await emailApi("/emails?limit=100"));
    const match = matchingGiftEmail(recent.data, row.recipient_email, row.invite_sent_at);
    if (!match) return { delivery: "Email activity unavailable", open: "No matching email record found" };
    emailId = match.id;
    const { error: saveError } = await db.from("gift_claims").update({ invitation_email_id: emailId }).eq("id", id).is("invitation_email_id", null);
    if (saveError) throw new Error("Could not save the email reference.");
  }
  const email = emailSchema.parse(await emailApi(`/emails/${encodeURIComponent(emailId)}`));
  if (!email.to.some((to) => to.toLowerCase() === row.recipient_email.toLowerCase())) throw new Error("Email activity does not match this invitation.");
  const delivery = ({ delivered: "Delivered", opened: "Delivered", clicked: "Delivered", sent: "Sent", bounced: "Bounced", failed: "Failed", complained: "Spam complaint", delivery_delayed: "Delivery delayed" } as Record<string, string>)[email.last_event] ?? "Delivery not confirmed";
  return { delivery, open: giftEmailActivityLabel(email.last_event, row.invitation_open_tracking) };
}
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { GIFT_STATUSES, giftClaimSchema } from "./gift-claims";
import {
  addGiftRecipient, listGifts, previewGiftEmail, readGiftInvite, sendGiftInvite, submitGiftClaim, updateGift, readMyGiftNotice,
} from "./gift-claims.server";

async function assertAdmin(supabase: { rpc: (fn: "has_role", args: { _role: "admin" }) => PromiseLike<{ data: unknown; error: unknown }> }) {
  const { data, error } = await supabase.rpc("has_role", { _role: "admin" });
  if (error || data !== true) throw new Error("Forbidden");
}

/* Public: the private link is the credential. */
export const getGiftInvite = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => readGiftInvite(data.token));

export const claimGift = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().max(200), claim: giftClaimSchema }).parse(d))
  .handler(async ({ data }) => submitGiftClaim(data.token, data.claim));

/* Administrators only. */
export const getMyGiftNotice = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => readMyGiftNotice(context.userId));

export const adminListGifts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase as never);
    return listGifts();
  });

export const adminGiftEmailActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never);
    const { readGiftEmailActivity } = await import("./gift-email-activity.server");
    return readGiftEmailActivity(data.id);
  });

export const adminAddGiftRecipient = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ email: z.string().trim().email().max(255) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never);
    return addGiftRecipient(data.email);
  });

export const adminUpdateGift = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid(),
    status: z.enum(GIFT_STATUSES),
    carrier: z.string().max(80),
    trackingNumber: z.string().max(80),
    trackingUrl: z.string().max(500),
    adminNotes: z.string().max(1000),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never);
    return updateGift(data);
  });

export const adminSendGiftInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never);
    return sendGiftInvite(data.id);
  });

export const adminPreviewGiftEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), kind: z.enum(["invitation", "confirmation"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase as never);
    return previewGiftEmail(data.id, data.kind);
  });

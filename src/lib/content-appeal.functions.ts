import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { APPEAL_NOTE_MAX, APPEAL_NOTE_MIN } from "./content-appeal-rules";

async function actingForCampaigns(userId: string, write: boolean) {
  const { resolveActingAccount, assertPermission } = await import("./acting-account.server");
  const acting = await resolveActingAccount(userId);
  assertPermission(acting, "campaigns");
  if (write && !acting.isOwner && !["admin", "editor"].includes(acting.role)) {
    throw new Error("Read-only team members cannot change campaigns. Ask the business owner for edit access.");
  }
  return acting;
}

export const getCampaignReviewStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ campaignId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const acting = await actingForCampaigns(context.userId, false);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { campaignReviewStatus } = await import("./content-appeal.server");
    return campaignReviewStatus(supabaseAdmin, data.campaignId, acting.accountId);
  });

const RequestSchema = z.object({
  campaignId: z.string().uuid(),
  note: z.string().trim().min(APPEAL_NOTE_MIN).max(APPEAL_NOTE_MAX),
  confirmed: z.literal(true),
  userAgent: z.string().max(500).optional(),
});

export const requestCampaignContentReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => RequestSchema.parse(d))
  .handler(async ({ data, context }) => {
    const acting = await actingForCampaigns(context.userId, true);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { requestCampaignReview } = await import("./content-appeal.server");
    return requestCampaignReview(supabaseAdmin, {
      campaignId: data.campaignId,
      accountId: acting.accountId,
      userId: context.userId,
      note: data.note,
      ...(data.userAgent ? { userAgent: data.userAgent } : {}),
    });
  });

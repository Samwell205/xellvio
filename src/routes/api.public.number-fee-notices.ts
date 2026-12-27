import { isAuthorizedCronRequest } from "@/lib/cron-auth.server";
import { createFileRoute } from "@tanstack/react-router";

/**
 * Scheduled warnings for unpaid monthly number fees (day 1, 7, 23, 29) and the
 * notice after a removal. Kept on its own schedule so slower lifecycle work
 * can never stop these from going out. Charging itself stays in SQL.
 */
export const Route = createFileRoute("/api/public/number-fee-notices")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await isAuthorizedCronRequest(request))) {
          return new Response("Unauthorized", { status: 401 });
        }
        const { runNumberFeeNotices } = await import("@/lib/twilio-line-fees.server");
        try {
          return Response.json(await runNumberFeeNotices());
        } catch (e) {
          console.error("[number fee notices]", e);
          return Response.json({ error: "Number fee notices failed" }, { status: 500 });
        }
      },
    },
  },
});

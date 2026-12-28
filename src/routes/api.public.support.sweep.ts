import { createFileRoute } from "@tanstack/react-router";

// Hourly reminder / auto-close check. Idempotent: timing comes from stored
// timestamps and each email is sent at most once, so an early call does nothing.
export const Route = createFileRoute("/api/public/support/sweep")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Only the scheduler may trigger the sweep. It proves itself with the private
        // job secret kept in the database, never a value written into project files.
        const { isAuthorizedCronRequest } = await import("@/lib/cron-auth.server");
        if (!(await isAuthorizedCronRequest(request))) return new Response("Unauthorized", { status: 401 });
        const { sweepTickets } = await import("@/lib/support-tickets.server");
        return Response.json(await sweepTickets());
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { WHOP_ACCOUNT_ID, WHOP_REFERENCE } from "@/lib/whop-payment";
import { readWhopBody, verifyWhopSignature, settleWhopPayment } from "@/lib/whop.server";

const eventSchema = z.object({
  type: z.string(),
  account_id: z.string().optional(),
  data: z.object({ id: z.string(), metadata: z.record(z.string(), z.unknown()).nullable().optional() }),
});

export const Route = createFileRoute("/api/public/whop-webhook")({
  server: { handlers: {
    POST: async ({ request }) => {
      const secret = process.env["WHOP_WEBHOOK_SECRET"];
      if (!secret) return new Response("Payment notifications are not configured", { status: 503 });
      let body: string;
      try { body = await readWhopBody(request); }
      catch { return new Response("Payload too large", { status: 413 }); }
      if (!verifyWhopSignature(body, request.headers, secret)) return new Response("Invalid signature", { status: 401 });
      let event: z.infer<typeof eventSchema>;
      try { event = eventSchema.parse(JSON.parse(body)); }
      catch { return new Response("Invalid event", { status: 400 }); }
      if (!["payment.succeeded", "payment.failed", "payment.canceled"].includes(event.type) || (event.account_id && event.account_id !== WHOP_ACCOUNT_ID)) return Response.json({ received: true });
      const reference = event.data.metadata?.["reference"];
      if (typeof reference !== "string" || !WHOP_REFERENCE.test(reference) || event.data.metadata?.["purpose"] !== "credit_topup") return Response.json({ received: true });
      try {
        await settleWhopPayment(event.data.id, reference);
        return Response.json({ received: true });
      } catch {
        console.error("Whop payment confirmation failed; retry required");
        return new Response("Payment confirmation temporarily unavailable", { status: 503 });
      }
    },
  } },
});
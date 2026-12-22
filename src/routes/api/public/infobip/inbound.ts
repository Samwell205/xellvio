// Replies to a business's two-way number on the international route. The URL
// token is verified, then each reply goes to the shared inbound handler so
// opt-outs, the inbox and automations behave exactly as for other numbers.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Reply = z.object({
  messageId: z.string().min(1).max(120),
  from: z.string().min(5).max(20),
  to: z.string().min(5).max(20),
  text: z.string().max(4000).optional(),
  cleanText: z.string().max(4000).optional(),
  receivedAt: z.string().max(40).optional(),
}).passthrough();
const Body = z.object({ results: z.array(Reply).max(200) }).passthrough();

const e164 = (v: string) => `+${v.replace(/[^\d]/g, "")}`;

export const Route = createFileRoute("/api/public/infobip/inbound")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { verifyInfobipWebhookToken } = await import("@/lib/infobip.server");
        if (!verifyInfobipWebhookToken(new URL(request.url).searchParams.get("token"))) {
          return new Response("Invalid token", { status: 401 });
        }
        let json: unknown;
        try { json = JSON.parse(await request.text()); } catch { return new Response("Bad JSON", { status: 400 }); }
        const parsed = Body.safeParse(json);
        if (!parsed.success) return new Response("ok");
        const { handleTelnyxInboundMessage } = await import("@/lib/telnyx-inbound-routing.server");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        for (const r of parsed.data.results) {
          const from = e164(r.from);
          const to = e164(r.to);
          if (!/^\+[1-9]\d{6,14}$/.test(from) || !/^\+[1-9]\d{6,14}$/.test(to)) continue;
          // Any number a business still holds receives replies, paid or not, so
          // an opt-out is never lost.
          const { data: owner } = await (supabaseAdmin as any).from("intl_numbers").select("id")
            .eq("phone_number", to).eq("status", "active").maybeSingle();
          if (!owner) continue;
          const when = r.receivedAt ? new Date(r.receivedAt) : new Date();
          await handleTelnyxInboundMessage({
            data: {
              occurred_at: (Number.isNaN(when.getTime()) ? new Date() : when).toISOString(),
              payload: {
                id: `xlv-ib-in-${r.messageId}`,
                from: { phone_number: from },
                to: [{ phone_number: to }],
                text: String(r.text ?? r.cleanText ?? "").slice(0, 1600),
              },
            },
          });
        }
        return new Response("ok");
      },
    },
  },
});

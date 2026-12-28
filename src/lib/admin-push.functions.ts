import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(context: any) {
  const { data: ok } = await context.supabase.rpc("has_role", { _role: "admin" });
  if (!ok) throw new Error("Forbidden");
}

export const getVapidPublicKey = createServerFn({ method: "GET" }).handler(async () => {
  return { key: process.env.VAPID_PUBLIC_KEY ?? "" };
});

export const savePushSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { endpoint: string; p256dh: string; auth: string; user_agent?: string }) => {
    if (!d.endpoint || !d.p256dh || !d.auth) throw new Error("Invalid subscription");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // A subscription saved by another admin may only be taken over from the same
    // browser, proven by matching keys; knowing its address alone is not enough.
    const { data: existing } = await supabaseAdmin
      .from("admin_push_subscriptions")
      .select("user_id,p256dh,auth")
      .eq("endpoint", data.endpoint)
      .maybeSingle();
    if (existing && existing.user_id !== context.userId && (existing.p256dh !== data.p256dh || existing.auth !== data.auth)) {
      throw new Error("This notification subscription belongs to another admin.");
    }
    const { error } = await supabaseAdmin
      .from("admin_push_subscriptions")
      .upsert(
        {
          user_id: context.userId,
          endpoint: data.endpoint,
          p256dh: data.p256dh,
          auth: data.auth,
          user_agent: data.user_agent ?? null,
        },
        { onConflict: "endpoint" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removePushSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { endpoint: string }) => d)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("admin_push_subscriptions")
      .delete()
      .eq("endpoint", data.endpoint)
      .eq("user_id", context.userId);
    return { ok: true };
  });

export const sendTestPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { sendAdminPush } = await import("./admin-push.server");
    await sendAdminPush({
      title: "Xellvio test alert",
      body: "Push notifications are working. You'll be alerted on every event.",
      url: "/admin",
      tag: "test",
    });
    return { ok: true };
  });

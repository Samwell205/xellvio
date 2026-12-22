import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminPageHeading } from "@/components/admin/AdminPageHeading";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, ShieldOff, ShieldCheck, Ban, PlayCircle, Wand2, Link2, Users, MoreHorizontal } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { adminSetSuspension } from "@/lib/account.functions";
import {
  adminSuspendTenantSending,
  adminResumeTenantSending,
} from "@/lib/compliance-admin.functions";
import { adminBackfillProvisioning } from "@/lib/provision-account.functions";
import { adminSetClickDomain } from "@/lib/click-domain.functions";

export const Route = createFileRoute("/_authenticated/admin/accounts")({
  head: () => ({ meta: [{ title: "Tenant accounts · Xellvio Admin" }, { name: "description", content: "Manage Xellvio business accounts and sending access." }, { property: "og:title", content: "Tenant accounts · Xellvio Admin" }, { property: "og:description", content: "Manage business accounts and sending access." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  beforeLoad: async () => {
    const { data, error } = await supabase.rpc("has_role", { _role: "admin" });
    if (error || data !== true) throw redirect({ to: "/app" });
  },
  component: AdminAccountsPage,
});

function AdminAccountsPage() {
  const qc = useQueryClient();
  const accounts = useQuery({
    queryKey: ["admin", "accounts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("accounts")
        .select(
          "id,email,legal_business_name,company,onboarding_status,credit_balance,suspended_at,sending_suspended_at,sending_suspended_reason,created_at,signup_country,signup_region,signup_city,signup_ip,click_domain,last_seen_country,last_seen_city,last_seen_at",
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data ?? [];
    },
  });

  const suspendFn = useServerFn(adminSetSuspension);
  const setStatus = useMutation({
    mutationFn: ({ id, suspend }: { id: string; suspend: boolean }) =>
      suspendFn({ data: { accountId: id, suspend } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "accounts"] });
      toast.success("Tenant updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const killFn = useServerFn(adminSuspendTenantSending);
  const resumeFn = useServerFn(adminResumeTenantSending);
  const killSwitch = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      killFn({ data: { accountId: id, reason } }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["admin", "accounts"] });
      toast.success(
        r.telnyxOk
          ? "Sending paused"
          : "Sending paused. The connection could not be disabled; check the account before restoring sending.",
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const resumeSending = useMutation({
    mutationFn: (id: string) => resumeFn({ data: { accountId: id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "accounts"] });
      toast.success("Account sending restored. Campaigns paused by the hold are sending again; blocked or user-paused ones stay stopped.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const clickDomainFn = useServerFn(adminSetClickDomain);
  const setClickDomain = useMutation({
    mutationFn: ({ id, domain }: { id: string; domain: string }) =>
      clickDomainFn({ data: { accountId: id, domain } }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["admin", "accounts"] });
      toast.success(
        r.branded ? `Tracked links now use ${r.clickBase}` : "Reverted to the shared link domain",
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const backfillFn = useServerFn(adminBackfillProvisioning);
  const backfill = useMutation({
    mutationFn: () => backfillFn({ data: {} }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["admin", "accounts"] });
      toast.success(
        `Provisioned ${r.provisioned}/${r.scanned} dormant accounts${r.failed ? ` · ${r.failed} failed` : ""}`,
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="admin-data-page space-y-7">
      <AdminPageHeading eyebrow="Business directory" title="Tenant accounts" icon={Users}
        description="Your businesses, their account health and sending access. Keep everyday details in view and account controls close at hand."
        action={
        <Button
          variant="outline"
          onClick={() => backfill.mutate()}
          disabled={backfill.isPending}
          title="Complete messaging setup for accounts that still need it"
        >
          {backfill.isPending ? (
            <Loader2 className="size-4 animate-spin mr-2" />
          ) : (
            <Wand2 className="size-4 mr-2" />
          )}
          Backfill provisioning
        </Button>
        } />

      {accounts.isLoading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : (
        <Card className="overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4"><h2 className="text-sm font-semibold">Business directory</h2><span className="text-xs text-muted-foreground">{(accounts.data ?? []).length} accounts loaded</span></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="p-3">Business</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Link domain</th>

                  <th className="p-3 text-right">Balance</th>
                  <th className="p-3">Joined</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(accounts.data ?? []).map((a) => {
                  const suspended = a.onboarding_status === "suspended";
                  const sendingPaused = !!(a as any).sending_suspended_at;
                  return (
                    <tr key={a.id} className="border-t align-top transition-colors hover:bg-muted/30">
                      <td className="p-3 max-w-64">
                        <div className="flex items-start gap-3"><div className="grid size-9 shrink-0 place-items-center rounded-xl bg-admin-signal-soft text-sm font-semibold text-admin-signal">{(a.legal_business_name || a.company || a.email || "?").slice(0, 1).toUpperCase()}</div><div className="min-w-0"><div className="font-medium break-words">{a.legal_business_name || a.company || "Unnamed business"}</div><div className="mt-1 break-all text-xs text-muted-foreground">{a.email}</div></div></div>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-col gap-1">
                          <Badge
                            variant={
                              suspended
                                ? "destructive"
                                : a.onboarding_status === "active"
                                  ? "default"
                                  : "secondary"
                            }
                          >
                            {a.onboarding_status}
                          </Badge>
                          {sendingPaused && (
                            <Badge variant="destructive" className="w-fit">
                              <Ban className="size-3 mr-1" />
                              Sending paused
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {(() => {
                          const r = a as any;
                          const parts = [r.signup_city, r.signup_region, r.signup_country].filter(
                            Boolean,
                          );
                          const lastParts = [r.last_seen_city, r.last_seen_country].filter(Boolean);
                          if (parts.length === 0 && lastParts.length === 0)
                            return <span title="Captured on next sign-in">Unknown</span>;
                          return (
                            <div className="flex flex-col leading-tight">
                              <span className="text-foreground">
                                {parts.join(", ") || "Unknown"}
                              </span>
                              {r.signup_ip && <span className="text-xs">{r.signup_ip}</span>}
                              {lastParts.length > 0 && (
                                <span className="text-xs">Last seen: {lastParts.join(", ")}</span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      <td className="p-3">
                        <span className="text-xs font-mono text-muted-foreground">
                          {(a as any).click_domain || "xellvio.com"}/r/…
                        </span>
                      </td>

                      <td className="p-3 text-right tabular-nums">
                        ${Number(a.credit_balance).toFixed(2)}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {new Date(a.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="outline" size="sm" aria-label={`Manage ${a.email}`}><MoreHorizontal className="mr-2 size-4" />Manage</Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-64 p-2"><div className="flex flex-col gap-2">
                          {sendingPaused ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => resumeSending.mutate(a.id)}
                              disabled={resumeSending.isPending}
                              title="Lift the account hold only. Paused campaigns are not restarted."
                            >
                              <PlayCircle className="size-3.5 mr-1.5" />
                              Restore sending
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                const reason = window.prompt(
                                  "Reason for pausing sending? (visible in audit + tenant panel)",
                                );
                                if (!reason || reason.trim().length < 3) return;
                                killSwitch.mutate({ id: a.id, reason: reason.trim() });
                              }}
                              disabled={killSwitch.isPending}
                              title="Immediately pause this business’s sending"
                            >
                              <Ban className="size-3.5 mr-1.5" />
                              Kill sending
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const next = window.prompt(
                                "Branded click domain for tracked links (e.g. links.yourbrand.com). It must be connected to this project as a custom domain first. Leave empty to use the shared xellvio.com links.",
                                (a as any).click_domain ?? "",
                              );
                              if (next === null) return;
                              setClickDomain.mutate({ id: a.id, domain: next });
                            }}
                            disabled={setClickDomain.isPending}
                            title="Give this tenant its own short-link domain so carrier reputation is not shared"
                          >
                            <Link2 className="size-3.5 mr-1.5" />
                            Link domain
                          </Button>
                          <Button
                            size="sm"
                            variant={suspended ? "outline" : "secondary"}
                            onClick={() => setStatus.mutate({ id: a.id, suspend: !suspended })}
                            disabled={setStatus.isPending}
                          >
                            {suspended ? (
                              <>
                                <ShieldCheck className="size-3.5 mr-1.5" />
                                Reinstate
                              </>
                            ) : (
                              <>
                                <ShieldOff className="size-3.5 mr-1.5" />
                                Suspend account
                              </>
                            )}
                          </Button>
                        </div></DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
                {(accounts.data ?? []).length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No accounts yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

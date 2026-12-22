import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AdminPageHeading } from "@/components/admin/AdminPageHeading";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Megaphone, ExternalLink, Search, Radio } from "lucide-react";
import { useMemo, useState } from "react";
import { adminListCampaigns } from "@/lib/admin-campaigns.functions";
import { formatUSD } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/admin/campaigns/")({
  head: () => ({ meta: [{ title: "Campaigns · Xellvio Admin" }, { name: "description", content: "Monitor Xellvio campaigns, delivery and sending costs." }, { property: "og:title", content: "Campaigns · Xellvio Admin" }, { property: "og:description", content: "Monitor campaigns and delivery." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminCampaignsPage,
});

function AdminCampaignsPage() {
  const fn = useServerFn(adminListCampaigns);
  const q = useQuery({
    queryKey: ["admin", "campaigns"],
    queryFn: () => fn(),
    refetchInterval: 30_000,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const rows = useMemo(() => {
    const all = (q.data ?? []) as any[];
    return all.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!search) return true;
      const s = search.toLowerCase();
      return (
        (r.name ?? "").toLowerCase().includes(s) ||
        (r.account_label ?? "").toLowerCase().includes(s) ||
        (r.account_email ?? "").toLowerCase().includes(s)
      );
    });
  }, [q.data, search, statusFilter]);

  const statuses = [
    "all",
    "draft",
    "scheduled",
    "sending",
    "sent",
    "completed",
    "paused",
    "blocked_content",
  ];

  return (
    <div className="admin-data-page admin-campaign-page space-y-7">
      <AdminPageHeading eyebrow="Messaging operations" title="Campaigns" icon={Megaphone}
        description="Follow every campaign from draft to delivery. Open a report for a closer look at results, costs and failures."
        action={<div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs text-muted-foreground"><Radio className="size-4 text-admin-signal" />Updates every 30 seconds</div>} />

      <Card className="rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative w-full sm:w-72"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search campaign or tenant…"
          aria-label="Search campaigns"
          className="pl-9"
        />
        </div>
        <div className="flex gap-1 flex-wrap">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              aria-pressed={statusFilter === s}
              className={`text-xs px-3 py-2 rounded-lg border ${statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted"}`}
            >
              {s === "blocked_content" ? "Content blocked" : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </Card>

      {q.isError ? (
        <Card className="p-4 text-sm text-destructive">
          Failed to load: {(q.error as any)?.message ?? String(q.error)}
        </Card>
      ) : q.isLoading ? (
        <div className="flex justify-center h-32 items-center">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : (
        <Card className="overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-border px-5 py-4"><h2 className="text-sm font-semibold">Campaign activity</h2><span className="text-xs text-muted-foreground">{rows.length} campaigns shown</span></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] table-fixed text-sm">
              <colgroup><col style={{width:"10%"}} /><col style={{width:"17%"}} /><col style={{width:"25%"}} /><col style={{width:"12%"}} /><col style={{width:"9%"}} /><col style={{width:"8%"}} /><col style={{width:"7%"}} /><col style={{width:"6%"}} /><col style={{width:"6%"}} /></colgroup>
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="p-3">When</th>
                  <th className="p-3">Tenant</th>
                  <th className="p-3">Campaign</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Recipients</th>
                  <th className="p-3 text-right">Delivered</th>
                  <th className="p-3 text-right">Failed</th>
                  <th className="p-3 text-right">Rate</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-t align-top transition-colors hover:bg-muted/30">
                    <td className="p-3 text-xs text-muted-foreground w-28">
                      {new Date(c.created_at).toLocaleString()}
                    </td>
                    <td className="p-3">
                      <div className="font-medium truncate" title={c.account_label}>{c.account_label}</div>
                      <div className="text-xs text-muted-foreground truncate" title={c.account_email}>{c.account_email}</div>
                    </td>
                    <td className="p-3 max-w-[280px]">
                      <div className="font-medium truncate flex items-center gap-1.5">
                        {c.is_mms && (
                          <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
                            MMS
                          </Badge>
                        )}
                        <span className="truncate">{c.name}</span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate">{c.message_body}</div>
                      <div className="text-xs mt-1 flex gap-2 flex-wrap">
                        <span>
                          Charged:{" "}
                          <span className="font-semibold">{formatUSD(Number(c.cost ?? 0))}</span>
                        </span>
                        {Number((c as any).reserved_cost ?? 0) > 0 && (
                          <span className="text-muted-foreground">
                            Not yet sent: {formatUSD(Number((c as any).reserved_cost))}
                          </span>
                        )}
                        <span className="text-muted-foreground">
                          Carrier: {formatUSD(Number(c.carrier_cost ?? 0))}
                        </span>
                        <span
                          className={
                            Number(c.margin ?? 0) >= 0
                              ? "text-success font-semibold"
                              : "text-destructive font-semibold"
                          }
                        >
                          Profit: {formatUSD(Number(c.margin ?? 0))}
                        </span>
                      </div>
                    </td>
                    <td className="p-3">
                      <Badge variant={c.status === "blocked_content" ? "destructive" : c.status === "sending" ? "default" : "outline"} className="whitespace-nowrap capitalize">{c.status.replaceAll("_", " ")}</Badge>
                    </td>
                    <td className="p-3 text-right tabular-nums">{c.total.toLocaleString()}</td>
                    <td className="p-3 text-right tabular-nums text-success">
                      {c.delivered.toLocaleString()}
                    </td>
                    <td className="p-3 text-right tabular-nums text-destructive">
                      {c.failed.toLocaleString()}
                    </td>
                    <td className="p-3 text-right tabular-nums">{c.delivery_rate}%</td>
                    <td className="p-3">
                      <Link
                        to="/admin/campaigns/$id"
                        params={{ id: c.id }}
                        className="text-primary text-xs inline-flex items-center gap-1 hover:underline"
                      >
                        Report <ExternalLink className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-muted-foreground">
                      No campaigns match.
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

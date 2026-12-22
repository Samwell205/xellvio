import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { adminListReviewQueue, adminResolveReview } from "@/lib/compliance-admin.functions";
import { AdminPageHeading } from "@/components/admin/AdminPageHeading";
import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle, Clock, ShieldCheck, MessageSquareText, ArrowUpRight, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/review-queue")({
  head: () => ({ meta: [{ title: "Content review · Xellvio Admin" }, { name: "description", content: "Review business explanations and decide on submitted campaign content." }, { property: "og:title", content: "Content review · Xellvio Admin" }, { property: "og:description", content: "Review submitted campaign content." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  beforeLoad: async () => {
    const { data, error } = await supabase.rpc("has_role", { _role: "admin" });
    if (error || data !== true) throw redirect({ to: "/app" });
  },
  component: ReviewQueuePage,
});

function ReviewQueuePage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const listFn = useServerFn(adminListReviewQueue);
  const listQ = useQuery({
    queryKey: ["review-queue", tab],
    queryFn: () => listFn({ data: { status: tab } }),
    refetchInterval: 15_000,
  });

  const resolveFn = useServerFn(adminResolveReview);
  const resolve = useMutation({
    mutationFn: (v: { reviewId: string; action: "approve" | "reject"; note?: string }) =>
      resolveFn({ data: v }),
    onSuccess: (_r, v) => {
      qc.invalidateQueries({ queryKey: ["review-queue"] });
      toast.success(
        v.action === "approve" ? "Approved — sending now" : "Rejected — campaign blocked",
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = listQ.data ?? [];

  return (
    <div className="admin-data-page space-y-7">
      <AdminPageHeading eyebrow="Trust & safety" title="Content review" icon={ShieldCheck}
        description="A clear decision for every campaign. Read the message, review the business’s explanation and choose what happens next."
        action={<Button variant="outline" onClick={() => listQ.refetch()} disabled={listQ.isFetching}><RefreshCw className={`mr-2 size-4 ${listQ.isFetching ? "animate-spin" : ""}`} />Refresh queue</Button>} />
      <div className="grid overflow-hidden rounded-2xl border border-admin-feature-line bg-admin-feature text-admin-feature-foreground md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="p-6 md:p-7">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-admin-highlight"><ShieldCheck className="size-4" /> Your decision matters</div>
          <h2 className="text-xl font-medium">Reviewed by you. Ready to move forward.</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-admin-feature-muted">Approval releases the exact reviewed content for sending. Scheduled times, sending holds and recipient protections still apply.</p>
        </div>
        <div className="flex flex-col justify-center gap-3 border-t border-admin-feature-line p-6 md:border-l md:border-t-0">
          <span className="text-xs uppercase tracking-widest text-admin-feature-muted">Account sending on hold?</span>
          <Link to="/admin/accounts" className="flex items-center justify-between text-sm font-medium text-admin-feature-foreground">Manage tenant accounts<ArrowUpRight className="size-4" /></Link>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1" aria-label="Review status">
          {(["pending", "approved", "rejected", "all"] as const).map((t) => (
            <Button key={t} size="sm" variant={tab === t ? "default" : "ghost"} aria-pressed={tab === t} onClick={() => setTab(t)} className={`rounded-lg capitalize ${tab === t ? "" : "text-foreground"}`}>{t === "pending" ? "Awaiting review" : t === "all" ? "All reviews" : t}</Button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">Updates every 15 seconds</span>
      </div>

      {listQ.isLoading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : listQ.isError ? (
        <Card className="p-8" role="alert"><p className="text-destructive">Could not load reviews.</p><Button variant="outline" className="mt-3" onClick={() => listQ.refetch()}>Try again</Button></Card>
      ) : rows.length === 0 ? (
        <Card className="flex min-h-72 flex-col items-center justify-center rounded-2xl border-dashed p-8 text-center">
          <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-admin-signal-soft text-admin-signal"><CheckCircle2 className="size-7" /></div>
          <h2 className="text-lg font-semibold">{tab === "pending" ? "You’re all caught up" : "No reviews here yet"}</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{tab === "pending" ? "When a business submits a blocked campaign, it will appear here for your decision. Nothing is approved automatically." : "Reviews with this status will appear here once a decision has been made."}</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {rows.map((r: any) => {
            const isPending = r.status === "pending";
            const reasons = Array.isArray(r.blocked_reasons) ? r.blocked_reasons : [];
            return (
              <Card key={r.id} className="overflow-hidden rounded-2xl p-5 space-y-5 md:p-7">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{r.tenant_label}</span>
                      {r.kind === "appeal" && <Badge>Review requested by business</Badge>}
                      <Badge variant={r.risk_score >= 70 ? "destructive" : "secondary"}>
                        Risk {r.risk_score}/100
                      </Badge>
                      <Badge variant="outline">
                        {r.status === "pending" ? (
                          <>
                            <Clock className="size-3 mr-1" />
                            Pending
                          </>
                        ) : r.status === "approved" || r.status === "auto_approved" ? (
                          <>
                            <CheckCircle2 className="size-3 mr-1" />
                            {r.status}
                          </>
                        ) : (
                          <>
                            <XCircle className="size-3 mr-1" />
                            {r.status}
                          </>
                        )}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(r.created_at).toLocaleString()}
                      {isPending && (
                        <> · awaiting admin decision</>
                      )}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-background p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><MessageSquareText className="size-4" />Message to review</div>
                  <div className="whitespace-pre-wrap break-words text-sm leading-7">{r.message_text}</div>
                </div>
                {r.kind === "appeal" && r.tenant_note && (
                  <div className="rounded-xl border border-admin-signal/20 bg-admin-signal-soft/40 p-5 text-sm">
                    <div className="text-xs font-semibold text-muted-foreground mb-1">Business explanation</div>
                    <div className="whitespace-pre-wrap">{r.tenant_note}</div>
                  </div>
                )}
                {r.kind === "appeal" && r.media_url && (
                  <a href={r.media_url} target="_blank" rel="noreferrer" className="text-xs underline text-muted-foreground">
                    View attached picture
                  </a>
                )}
                {reasons.length > 0 && (
                  <ul className="text-xs text-muted-foreground space-y-1 list-disc pl-5">
                    {reasons.map((x: any, i: number) => (
                      <li key={i}>
                        <span className="font-mono">{x.code}</span> — {x.message}
                      </li>
                    ))}
                  </ul>
                )}
                {isPending ? (
                  <div className="space-y-2">
                    <Textarea
                      aria-label={`Review note for ${r.tenant_label}`}
                      placeholder="Add a decision note (optional)"
                      value={notes[r.id] ?? ""}
                      onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                      className="text-sm"
                      rows={2}
                    />
                    <div className="flex flex-wrap gap-3 justify-end border-t border-border pt-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          resolve.mutate({ reviewId: r.id, action: "reject", note: notes[r.id] })
                        }
                        disabled={resolve.isPending}
                      >
                        <XCircle className="size-4 mr-1.5" />
                        Reject & block campaign
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          resolve.mutate({ reviewId: r.id, action: "approve", note: notes[r.id] })
                        }
                        disabled={resolve.isPending}
                      >
                        <CheckCircle2 className="size-4 mr-1.5" />
                        {r.kind === "appeal" ? "Approve & send now" : "Approve & resume send"}
                      </Button>
                    </div>
                  </div>
                ) : r.reviewer_note ? (
                  <div className="text-xs text-muted-foreground italic">
                    Note: {r.reviewer_note}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

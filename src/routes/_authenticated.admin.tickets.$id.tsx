import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { ArrowLeft, Bot, CheckCircle2, Loader2, Lock, Paperclip, RotateCcw, Send, Star, StickyNote, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge, TicketThread, type UploadFile } from "@/components/support/TicketThread";
import { adminDraftTicketReply, adminGetTicket, adminReplyTicket, adminSetTicketStatus } from "@/lib/support-tickets.functions";

export const Route = createFileRoute("/_authenticated/admin/tickets/$id")({
  head: () => ({ meta: [{ title: "Ticket — Admin" }] }),
  component: AdminTicket,
});

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function AdminTicket() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const getFn = useServerFn(adminGetTicket);
  const replyFn = useServerFn(adminReplyTicket);
  const statusFn = useServerFn(adminSetTicketStatus);
  const draftFn = useServerFn(adminDraftTicketReply);
  const q = useQuery({ queryKey: ["admin-ticket", id], queryFn: () => getFn({ data: { id } }) });
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["admin-ticket", id] }), qc.invalidateQueries({ queryKey: ["admin-tickets"] })]);
  const run = async (key: string, fn: () => Promise<unknown>, ok?: string) => {
    setBusy(key);
    try { await fn(); if (ok) toast.success(ok); await refresh(); } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(null); }
  };
  const reply = async (internal: boolean, close: boolean, resolve: boolean) => {
    const uploadFiles: UploadFile[] = await Promise.all(picked.map(async (file) => ({
      name: file.name,
      type: file.type,
      data: await fileToBase64(file),
    })));
    await replyFn({ data: { id, body: text, internal, close, resolve, files: uploadFiles } });
    setText("");
    setPicked([]);
    setFileError("");
  };
  const t = q.data?.ticket;
  const acct = q.data?.account;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/admin/tickets" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All tickets</Link>
      {q.isLoading ? <p className="text-muted-foreground">Loading…</p> : !t ? <Card className="p-8 text-center">Ticket not found.</Card> : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Ticket #{t.number} · {t.requester_name ? `${t.requester_name} · ` : ""}{t.requester_email}</p>
              <h1 className="text-2xl font-bold">{t.subject}</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                {acct ? <>Tenant: {acct.legal_business_name ?? acct.email} · balance ${Number(acct.credit_balance ?? 0).toFixed(2)}{acct.sending_suspended_at ? " · sending suspended" : ""}</> : "No tenant account matches this email"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={t.status} />
              {t.status === "closed"
                ? <Button size="sm" variant="outline" disabled={!!busy} onClick={() => run("reopen", () => statusFn({ data: { id, status: "open" } }), "Reopened")}><RotateCcw className="size-4" /> Reopen</Button>
                : <>
                    {t.status !== "resolved" && <Button size="sm" variant="outline" disabled={!!busy} onClick={() => run("resolve", () => statusFn({ data: { id, status: "resolved" } }), "Marked resolved — customer asked to confirm")}><CheckCircle2 className="size-4" /> Mark resolved</Button>}
                    <Button size="sm" variant="outline" disabled={!!busy} onClick={() => run("close", () => statusFn({ data: { id, status: "closed" } }), "Ticket closed")}><Lock className="size-4" /> Close</Button>
                  </>}
            </div>
          </div>
          {(t as any).feedback_rating != null && (
            <Card className="flex flex-wrap items-center gap-2 border-primary/30 bg-primary/5 p-4 text-sm">
              <CheckCircle2 className="size-4 text-primary" />
              <span className="font-medium">Customer confirmed the fix</span>
              <span className="flex items-center gap-0.5" aria-label={`${(t as any).feedback_rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`size-4 ${s <= (t as any).feedback_rating ? "fill-primary text-primary" : "text-muted-foreground/40"}`} />
                ))}
              </span>
              {(t as any).feedback_text && <span className="text-muted-foreground">— “{(t as any).feedback_text}”</span>}
            </Card>
          )}
          <TicketThread messages={q.data!.messages} viewer="admin" />
          <Card className="space-y-3 p-4">
            <Textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply to the customer, or an internal note…" />
            {!!picked.length && (
              <div className="flex flex-wrap gap-2">
                {picked.map((file, index) => (
                  <span key={`${file.name}-${index}`} className="flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-xs">
                    <Paperclip className="size-3" />{file.name}
                    <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setPicked((current) => current.filter((_, i) => i !== index))}><X className="size-3" /></button>
                  </span>
                ))}
              </div>
            )}
            {fileError && <p className="text-xs text-destructive">{fileError}</p>}
            <input ref={fileInput} type="file" multiple hidden accept="image/*,.pdf,.csv,.txt,.xls,.xlsx,.doc,.docx" onChange={(e) => {
              const list = Array.from(e.target.files ?? []);
              e.target.value = "";
              const big = list.find((file) => file.size > MAX_FILE_BYTES);
              setFileError(big ? `"${big.name}" is larger than 10 MB.` : "");
              setPicked((current) => [...current, ...list.filter((file) => file.size <= MAX_FILE_BYTES)].slice(0, 5));
            }} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" disabled={!!busy} onClick={() => run("draft", async () => {
                  const r = await draftFn({ data: { id } }); setText(r.draft);
                }, "Draft ready — review before sending")}>
                  {busy === "draft" ? <Loader2 className="size-4 animate-spin" /> : <Bot className="size-4" />} Draft with copilot
                </Button>
                <Button variant="ghost" size="sm" disabled={!!busy || picked.length >= 5} onClick={() => fileInput.current?.click()}><Paperclip className="size-4" /> Attach file</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" size="sm" disabled={!!busy || !text.trim()} onClick={() => run("note", () => reply(true, false, false), "Note added")}><StickyNote className="size-4" /> Internal note</Button>
                <Button variant="outline" size="sm" disabled={!!busy || !text.trim()} onClick={() => run("sendresolve", () => reply(false, false, true), "Sent — customer asked to confirm the fix")}>Send & mark resolved</Button>
                <Button variant="outline" size="sm" disabled={!!busy || !text.trim()} onClick={() => run("sendclose", () => reply(false, true, false), "Sent and closed")}>Send & close</Button>
                <Button size="sm" disabled={!!busy || !text.trim()} onClick={() => run("send", () => reply(false, false, false), "Reply sent")}>
                  {busy === "send" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send reply
                </Button>
              </div>
            </div>
            {t.status === "closed" && <p className="text-xs text-muted-foreground">Sending a reply reopens the conversation as "waiting on customer".</p>}
          </Card>
        </>
      )}
    </div>
  );
}

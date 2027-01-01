import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, Eye, Gift, Mail, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { GIFT_STATUSES, GIFT_STATUS_LABEL, GIFT_TITLE, adminStatusAllowed, type GiftStatus } from "@/lib/gift-claims";
import {
  adminAddGiftRecipient, adminListGifts, adminPreviewGiftEmail, adminSendGiftInvite, adminUpdateGift, adminGiftEmailActivity,
} from "@/lib/gift-claims.functions";

export const Route = createFileRoute("/_authenticated/admin/gifts")({
  head: () => ({
    meta: [
      { title: "Appreciation gifts — Xellvio Admin" },
      { name: "description", content: "Manage customer appreciation gift links, claims, delivery status and tracking." },
      { property: "og:title", content: "Appreciation gifts — Xellvio Admin" },
      { property: "og:description", content: "Manage customer appreciation gift requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminGiftsPage,
});

type GiftRow = Awaited<ReturnType<typeof adminListGifts>>[number];
const when = (v: string | null) => (v ? new Date(v).toLocaleString() : null);

function AdminGiftsPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(adminListGifts);
  const addFn = useServerFn(adminAddGiftRecipient);
  const list = useQuery({ queryKey: ["admin-gifts"], queryFn: () => listFn() });
  const [email, setEmail] = useState("");
  const add = useMutation({
    mutationFn: () => addFn({ data: { email } }),
    onSuccess: (r) => {
      if (!r.ok) return void toast.error(r.message);
      toast.success(r.message);
      setEmail("");
      void qc.invalidateQueries({ queryKey: ["admin-gifts"] });
    },
    onError: () => toast.error("Enter a valid email address."),
  });
  const rows = list.data ?? [];
  const count = (test: (r: GiftRow) => boolean) => rows.filter(test).length;
  const stats = [
    { label: "Selected customers", value: rows.length },
    { label: "Invitations sent", value: count((r) => r.invite_sent_at !== null) },
    { label: "Claimed", value: count((r) => r.claimed_at !== null) },
    { label: "Shipped or delivered", value: count((r) => r.status === "shipped" || r.status === "delivered") },
  ];

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><Gift className="size-6" /> Appreciation gifts</h1>
        <p className="text-sm text-muted-foreground">{GIFT_TITLE}. Each customer has a private link that can be claimed once. No email goes out until you press Send invitation.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-2xl font-bold tabular-nums">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </Card>
        ))}
      </div>

      {list.isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {list.isError && <Card className="p-6 text-sm text-destructive">Gift requests could not be loaded. Refresh to try again.</Card>}
      <div className="space-y-4">{rows.map((r) => <GiftCard key={r.id} row={r} />)}</div>

      <Card className="p-5">
        <h2 className="font-semibold">Add another customer</h2>
        <p className="text-sm text-muted-foreground">Creates a private gift link for the business with this email. Nothing is emailed.</p>
        <form className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Input type="email" aria-label="Customer email" placeholder="customer@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" variant="outline" disabled={!email.trim() || add.isPending}>Add customer</Button>
        </form>
      </Card>
    </div>
  );
}

function GiftCard({ row }: { row: GiftRow }) {
  const qc = useQueryClient();
  const activityFn = useServerFn(adminGiftEmailActivity);
  const activity = useQuery({
    queryKey: ["gift-email-activity", row.id, row.invite_sent_at],
    queryFn: () => activityFn({ data: { id: row.id } }),
    enabled: !!row.invite_sent_at,
    staleTime: 60_000,
    retry: false,
  });
  const updateFn = useServerFn(adminUpdateGift);
  const sendFn = useServerFn(adminSendGiftInvite);
  const previewFn = useServerFn(adminPreviewGiftEmail);
  const claimed = row.claimed_at !== null;
  const [status, setStatus] = useState<GiftStatus>(row.status);
  const [carrier, setCarrier] = useState(row.carrier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(row.tracking_number ?? "");
  const [trackingUrl, setTrackingUrl] = useState(row.tracking_url ?? "");
  const [adminNotes, setAdminNotes] = useState(row.admin_notes ?? "");
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const done = (r: { ok: boolean; message: string }) => {
    if (!r.ok) return void toast.error(r.message);
    toast.success(r.message);
    void qc.invalidateQueries({ queryKey: ["admin-gifts"] });
  };
  const save = useMutation({
    mutationFn: () => updateFn({ data: { id: row.id, status, carrier, trackingNumber, trackingUrl, adminNotes } }),
    onSuccess: done, onError: () => toast.error("Could not save the changes."),
  });
  const send = useMutation({ mutationFn: () => sendFn({ data: { id: row.id } }), onSuccess: done, onError: () => toast.error("The invitation could not be sent.") });
  const show = useMutation({
    mutationFn: (kind: "invitation" | "confirmation") => previewFn({ data: { id: row.id, kind } }),
    onSuccess: (r) => (r ? setPreview(r) : toast.error("Preview unavailable.")),
    onError: () => toast.error("Preview unavailable."),
  });
  const address = [row.address_line1, row.address_line2, row.city, `${row.region ?? ""} ${row.postal_code ?? ""}`.trim(), row.country].filter(Boolean).join(", ");

  return (
    <Card className="space-y-5 p-5" data-testid={`gift-${row.display_name}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold">{row.display_name}</h2>
          <p className="truncate text-sm text-muted-foreground">{row.first_name} · {row.recipient_email}</p>
        </div>
        <Badge variant={claimed ? "default" : "secondary"} className="shrink-0">{GIFT_STATUS_LABEL[row.status]}</Badge>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`link-${row.id}`}>Private gift link</Label>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input id={`link-${row.id}`} readOnly value={row.link} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
          <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(row.link).then(() => toast.success("Link copied"), () => toast.error("Could not copy the link"))}>
            <Copy className="size-4" /> Copy
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={show.isPending} onClick={() => show.mutate("invitation")}><Eye className="size-4" /> Preview invitation</Button>
        <Button type="button" variant="outline" size="sm" disabled={show.isPending} onClick={() => show.mutate("confirmation")}><Mail className="size-4" /> Preview confirmation</Button>
        {!claimed && !row.invite_sent_at && (
          <AlertDialog>
            <AlertDialogTrigger asChild><Button type="button" size="sm" disabled={send.isPending}><Send className="size-4" /> Send invitation</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Send the invitation to {row.display_name}?</AlertDialogTitle>
                <AlertDialogDescription>The gift invitation email goes to {row.recipient_email} now. It can be sent only once.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Not yet</AlertDialogCancel>
                <AlertDialogAction onClick={() => send.mutate()}>Send invitation</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <span className="text-xs text-muted-foreground">{row.invite_sent_at ? `Invitation sent ${when(row.invite_sent_at)}` : "Invitation not sent"}</span>
      </div>

      {row.invite_sent_at && (
        <div className="space-y-2 rounded-xl border bg-muted/40 p-4" data-testid={`gift-email-${row.display_name}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Invitation email activity</h3>
            <Button type="button" variant="outline" size="sm" disabled={activity.isFetching} onClick={() => void activity.refetch()}>Refresh email activity</Button>
          </div>
          {activity.data ? <div className="flex flex-wrap gap-2"><Badge variant="secondary">{activity.data.delivery}</Badge><Badge variant="outline">{activity.data.open}</Badge></div>
            : <p className="text-sm text-muted-foreground">{activity.isError ? "Email activity is temporarily unavailable. Try refreshing." : "Checking email activity…"}</p>}
          <p className="text-xs text-muted-foreground">Email apps may block tracking or load images automatically. A reported open is not proof the customer read the message.{activity.data?.open === "Open tracking unavailable for this invitation" ? " This invitation was sent with open tracking off; earlier opens cannot be recovered." : " No reported open does not mean the message is unread."}</p>
        </div>
      )}

      {claimed ? (
        <dl className="grid gap-x-6 gap-y-3 rounded-xl bg-muted p-4 text-sm sm:grid-cols-2">
          <Info label="Full name" value={row.full_name} />
          <Info label="Name on gifts" value={row.custom_name} />
          <Info label="T-shirt" value={`${row.shirt_color ?? ""}, size ${row.shirt_size ?? ""}`} />
          <Info label="Phone" value={row.phone} />
          <div className="sm:col-span-2"><Info label="Shipping address" value={address} /></div>
          <Info label="Claimed" value={when(row.claimed_at)} />
        </dl>
      ) : (
        <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">Waiting for the customer to submit their details.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`status-${row.id}`}>Delivery status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as GiftStatus)} disabled={!claimed}>
            <SelectTrigger id={`status-${row.id}`} aria-label="Delivery status"><SelectValue /></SelectTrigger>
            <SelectContent>
              {GIFT_STATUSES.filter((s) => adminStatusAllowed(claimed, s)).map((s) => <SelectItem key={s} value={s}>{GIFT_STATUS_LABEL[s]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2"><Label htmlFor={`carrier-${row.id}`}>Courier</Label><Input id={`carrier-${row.id}`} value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="e.g. DHL" /></div>
        <div className="space-y-2"><Label htmlFor={`tn-${row.id}`}>Tracking number</Label><Input id={`tn-${row.id}`} value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor={`tu-${row.id}`}>Tracking link</Label><Input id={`tu-${row.id}`} value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} placeholder="https://" /></div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor={`notes-${row.id}`}>Private notes</Label><Textarea id={`notes-${row.id}`} value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} rows={2} /></div>
      </div>
      <div className="flex justify-end"><Button type="button" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save changes"}</Button></div>

      <Dialog open={preview !== null} onOpenChange={(o) => { if (!o) setPreview(null); }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{preview?.subject}</DialogTitle>
            <DialogDescription>Exactly what {row.recipient_email} would receive. This is a preview — nothing has been sent.</DialogDescription>
          </DialogHeader>
          {preview && <iframe title="Email preview" sandbox="" srcDoc={preview.html} className="h-[65vh] w-full rounded-lg border border-border bg-white" />}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium [overflow-wrap:anywhere]">{value || "—"}</dd>
    </div>
  );
}

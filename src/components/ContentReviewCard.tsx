import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Clock, Loader2, ShieldOff, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getCampaignReviewStatus, requestCampaignContentReview } from "@/lib/content-appeal.functions";
import { APPEAL_NOTE_MAX, APPEAL_NOTE_MIN } from "@/lib/content-appeal-rules";

/** Shown on a campaign the content check stopped: lets the business ask an admin to review it. */
export function ContentReviewCard({ campaignId, reason }: { campaignId: string; reason?: string | null }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const statusFn = useServerFn(getCampaignReviewStatus);
  const statusQ = useQuery({
    queryKey: ["campaign-content-review", campaignId],
    queryFn: () => statusFn({ data: { campaignId } }),
    refetchInterval: (q) => (q.state.data?.state === "pending" ? 10_000 : false),
  });

  const requestFn = useServerFn(requestCampaignContentReview);
  const request = useMutation({
    mutationFn: (note: string) =>
      requestFn({
        data: { campaignId, note, confirmed: true, userAgent: navigator.userAgent.slice(0, 500) },
      }),
    onSuccess: () => {
      setOpen(false);
      toast.success("Sent for review. It will send as soon as it is approved.");
      qc.invalidateQueries({ queryKey: ["campaign-content-review", campaignId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const st = statusQ.data;

  if (st?.state === "pending") {
    return (
      <div className="rounded-md border border-primary/40 bg-primary/5 p-4 flex items-start gap-3">
        <Clock className="size-5 text-primary shrink-0 mt-0.5" />
        <div className="text-sm">
          <div className="font-semibold mb-0.5">Waiting for review</div>
          <div className="text-muted-foreground">
            Our team is reviewing this message. Nothing has been sent and you have not been charged. The
            campaign sends automatically as soon as it is approved — you don't need to do anything else.
          </div>
        </div>
      </div>
    );
  }

  if (st?.state === "approved") {
    return (
      <div className="rounded-md border border-success/40 bg-success/5 p-4 flex items-start gap-3">
        <CheckCircle2 className="size-5 text-success shrink-0 mt-0.5" />
        <div className="text-sm">
          <div className="font-semibold mb-0.5">Approved after review</div>
          <div className="text-muted-foreground">This message was approved and released for sending.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-destructive/40 bg-destructive/5 p-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:flex sm:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {st?.state === "rejected" ? (
          <XCircle className="size-5 text-destructive shrink-0 mt-0.5" />
        ) : (
          <ShieldOff className="size-5 text-destructive shrink-0 mt-0.5" />
        )}
        <div className="min-w-0 text-sm">
          <div className="font-semibold mb-0.5">
            {st?.state === "rejected" ? "Reviewed and not approved" : "Blocked by the content check"}
          </div>
          <div className="text-muted-foreground">
            {st?.state === "rejected"
              ? (st.reviewerNote ?? "Our team reviewed this message and could not approve it.")
              : (reason ?? "This message was not sent because it did not pass our content check.")}
          </div>
          {st?.state === "none" && st.canRequest && (
            <div className="text-xs mt-1 text-muted-foreground">
              Think this is a mistake? Send it to our team for review. If it is approved, the campaign sends
              right away.
            </div>
          )}
          {st && !st.canRequest && st.state === "none" && st.refusal && (
            <div className="text-xs mt-1 text-muted-foreground">{st.refusal}</div>
          )}
          {st?.state === "rejected" && (
            <div className="text-xs mt-1 text-muted-foreground">
              Change the message and create a new campaign to try again.
            </div>
          )}
        </div>
      </div>
      {statusQ.isLoading ? (
        <Loader2 className="size-4 animate-spin text-muted-foreground shrink-0" />
      ) : st?.canRequest ? (
        <Button size="sm" className="shrink-0" onClick={() => setOpen(true)}>
          Request review
        </Button>
      ) : null}

      <ReviewRequestDialog
        open={open}
        onOpenChange={setOpen}
        pending={request.isPending}
        onSubmit={(text) => request.mutate(text)}
      />
    </div>
  );
}

/** The explanation and consent a business gives when it sends a blocked campaign for review. */
export function ReviewRequestDialog({
  open,
  onOpenChange,
  pending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  onSubmit: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const noteOk = note.trim().length >= APPEAL_NOTE_MIN;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send this campaign for review</DialogTitle>
          <DialogDescription>
            Our team will read the exact message. If it is approved, the campaign is sent immediately.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label htmlFor="review-note" className="text-sm font-medium">
              What are you promoting, and who are the recipients?
            </label>
            <Textarea
              id="review-note"
              className="mt-1.5 text-sm"
              rows={4}
              maxLength={APPEAL_NOTE_MAX}
              placeholder="Example: We sell handbags. The numbers are the bag sizes in litres and their prices. Recipients are our existing customers."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-1">
              A link to your shop or product page helps us decide faster.
            </p>
          </div>
          <label className="flex items-start gap-3 text-sm cursor-pointer">
            <Checkbox checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} className="mt-0.5" />
            <span className="leading-snug">
              I confirm every recipient opted in to receive texts from me and that this message follows the
              Acceptable Use Policy. Normal sending charges and opt-outs apply once it is approved.
            </span>
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          <Button onClick={() => onSubmit(note.trim())} disabled={!noteOk || !confirmed || pending}>
            {pending && <Loader2 className="size-4 mr-1.5 animate-spin" />}
            Submit for review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

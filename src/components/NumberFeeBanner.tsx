import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { getNumberFeeStatus } from "@/lib/twilio-lines.functions";

/** Shown on every business page while the monthly number fee is unpaid. */
export function NumberFeeBanner() {
  const load = useServerFn(getNumberFeeStatus);
  const { data } = useQuery({ queryKey: ["number-fee-status"], queryFn: () => load(), staleTime: 60_000 });
  const owed = data?.overdue;
  if (!owed) return null;
  const removal = new Date(owed.removalAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  return (
    <div role="alert" className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-sm sm:flex sm:items-center">
      <AlertTriangle className="size-4 shrink-0 text-destructive" />
      <p className="min-w-0 flex-1">
        <span className="font-medium">Your monthly number fee is overdue.</span>{" "}
        Sending is paused until the ${owed.feeUsd.toFixed(2)} fee for {owed.phoneNumber} is paid. If it stays unpaid, the number will be removed from your account on {removal}.
      </p>
      <Link to="/app/billing" className="col-start-2 shrink-0 font-medium underline underline-offset-4">Add credit</Link>
    </div>
  );
}

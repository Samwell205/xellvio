import { CountryFlag } from "@/components/CountryFlag";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Globe2, Loader2, MessagesSquare, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { COUNTRIES } from "@/lib/countries";
import { checkIntlNumberAvailability, getIntlMessaging, purchaseIntlNumber } from "@/lib/intl-numbers.functions";

const usd = (n: number) => `US$${Number(n).toFixed(2)}`;
const countryName = (cc: string) => COUNTRIES.find((c) => c.iso === cc)?.name ?? cc;

/**
 * Messaging outside the USA and Canada: one-way (sender name, send only) or
 * two-way (a bought number customers can reply to).
 */
export function IntlMessagingCard({ oneWay }: { oneWay: ReactNode }) {
  const qc = useQueryClient();
  const infoFn = useServerFn(getIntlMessaging);
  const checkFn = useServerFn(checkIntlNumberAvailability);
  const buyFn = useServerFn(purchaseIntlNumber);
  const info = useQuery({ queryKey: ["intl-messaging"], queryFn: () => infoFn() });
  const [mode, setMode] = useState<"one_way" | "two_way">("one_way");
  const [country, setCountry] = useState("");
  const [confirming, setConfirming] = useState(false);

  const availability = useQuery({
    queryKey: ["intl-number-availability", country],
    queryFn: () => checkFn({ data: { country } }),
    enabled: mode === "two_way" && country.length === 2,
    staleTime: 60_000,
  });
  const buy = useMutation({
    mutationFn: () => buyFn({ data: { country, confirmed: true } }),
    onSuccess: (r) => {
      toast.success(`Your two-way number is ready: ${r.phone_number}`);
      setConfirming(false);
      setCountry("");
      ["intl-messaging", "sender-assets", "account", "intl-number-availability"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
    onError: (e: unknown) => {
      setConfirming(false);
      toast.error(e instanceof Error ? e.message : "The number could not be bought. You were not charged.");
    },
  });

  const d = info.data;
  const restricted = new Set(d?.restricted ?? []);
  const owned = d?.numbers ?? [];
  const ownedCountries = new Set(owned.map((n) => n.country_code));
  const choices = COUNTRIES
    .filter((c) => (d?.active_countries ?? []).includes(c.iso) && !restricted.has(c.iso) && !ownedCountries.has(c.iso))
    .sort((a, b) => a.name.localeCompare(b.name));
  const enoughCredit = d ? d.balance >= d.due_now_usd : false;
  const canBuy = Boolean(country) && availability.data?.available === true && enoughCredit && !buy.isPending;

  const option = (key: "one_way" | "two_way", title: string, text: string, Icon: typeof Send) => (
    <button
      type="button"
      role="radio"
      aria-checked={mode === key}
      onClick={() => setMode(key)}
      className={`rounded-2xl border p-4 text-left transition-colors ${mode === key ? "border-primary bg-primary/10 ring-2 ring-primary/30" : "bg-background hover:border-primary/40"}`}
    >
      <div className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-primary" /> {title}</div>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </button>
  );

  return (
    <div className="space-y-3">
      <Card className="p-6 space-y-5 rounded-3xl">
        <div>
          <div className="text-lg font-semibold flex items-center gap-2"><Globe2 className="size-5 text-primary" /> Messaging outside the USA and Canada</div>
          <p className="text-sm text-muted-foreground">Choose your preferred messaging type.</p>
        </div>
        <div role="radiogroup" aria-label="Messaging type" className="grid gap-3 sm:grid-cols-2">
          {option("one_way", "One-way", "Used only for sending messages, such as offers, notifications and reminders. Customers cannot reply.", Send)}
          {option("two_way", "Two-way", "Used for both sending and receiving messages, so you can have a conversation with customers.", MessagesSquare)}
        </div>

        {owned.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your two-way numbers</div>
            <ul className="divide-y divide-border rounded-2xl border">
              {owned.map((n) => {
                const overdue = n.billing_status !== "current";
                return (
                  <li key={n.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 text-sm">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-medium"><CountryFlag iso={n.country_code} /><span className="truncate">{n.phone_number} · {countryName(n.country_code)}</span></div>
                      <div className="truncate text-xs text-muted-foreground">
                        {overdue
                          ? "Monthly fee unpaid — add credit to keep this number"
                          : `${usd(n.monthly_fee_usd)} a month${n.renews_at ? ` · next payment ${new Date(n.renews_at).toLocaleDateString()}` : ""}${n.inbound_ready ? "" : " · replies being switched on"}`}
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${overdue ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success"}`}>
                      {overdue ? "Payment due" : "Active"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {mode === "one_way" ? (
          <div className="flex gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
            <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600" />
            <p>
              Add your sender name below and start sending — no registration needed. Some phone networks replace
              the name with a neutral one, for example <span className="font-semibold">ServiceSMS</span>, so always say who you are in the message.
            </p>
          </div>
        ) : (
          <div className="space-y-4 rounded-2xl border bg-muted/40 p-4">
            <div>
              <div className="font-semibold">Buy your own number</div>
              <p className="text-sm text-muted-foreground">Pick the country you send to. The number is set up for you straight away and replies arrive in your Inbox.</p>
            </div>
            <div className="space-y-1.5 max-w-sm">
              <Label htmlFor="two-way-country">Which country are you sending messages to?</Label>
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger id="two-way-country"><SelectValue placeholder="Select a country…" /></SelectTrigger>
                <SelectContent className="max-h-80">
                  {choices.map((c) => <SelectItem key={c.iso} value={c.iso}><span className="flex items-center gap-2"><CountryFlag iso={c.iso} />{c.name}</span></SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {d && (
              <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 max-w-xl">
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">One-time fee (per number)</dt><dd className="font-semibold">{usd(d.setup_fee_usd)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Monthly fee (per number)</dt><dd className="font-semibold">{usd(d.monthly_fee_usd)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Total due now</dt><dd className="font-semibold text-primary">{usd(d.due_now_usd)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Your credit</dt><dd className="font-semibold">{usd(d.balance)}</dd></div>
              </dl>
            )}
            {country && availability.isFetching && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Checking numbers for {countryName(country)}…</p>
            )}
            {country && !availability.isFetching && availability.data?.available && (
              <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="size-4" /> A number is available for {countryName(country)}.</p>
            )}
            {country && !availability.isFetching && availability.data && !availability.data.available && (
              <p className="flex items-start gap-2 text-sm text-muted-foreground"><AlertCircle className="size-4 shrink-0 mt-0.5" /> {availability.data.reason}</p>
            )}
            {d && !enoughCredit && (
              <p className="text-sm text-muted-foreground">You need {usd(d.due_now_usd)} in credit to buy a number.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button disabled={!canBuy} onClick={() => setConfirming(true)}>Buy a number</Button>
              <Button asChild variant="outline"><Link to="/app/billing">Add credit</Link></Button>
            </div>
            <p className="text-xs text-muted-foreground">
              The monthly fee is taken from your credit each month. If it stays unpaid for 7 days the number is removed. Fees are not returned.
            </p>
          </div>
        )}
      </Card>

      {mode === "one_way" && oneWay}

      <Dialog open={confirming} onOpenChange={(o) => { if (!buy.isPending) setConfirming(o); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment summary</DialogTitle>
            <DialogDescription>Check everything before paying. The amount is taken from your credit.</DialogDescription>
          </DialogHeader>
          {d && (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Country</dt><dd className="flex items-center gap-2 font-medium"><CountryFlag iso={country} />{countryName(country)}</dd></div>
              <div className="flex justify-between"><dt>One-time fee (per number)</dt><dd className="font-medium">{usd(d.setup_fee_usd)}</dd></div>
              <div className="flex justify-between"><dt>Monthly fee (per number)</dt><dd className="font-medium">{usd(d.monthly_fee_usd)}</dd></div>
              <div className="flex justify-between border-t pt-2 text-base font-semibold"><dt>Total due now</dt><dd className="text-primary">{usd(d.due_now_usd)}</dd></div>
              <p className="text-xs text-muted-foreground">Then {usd(d.monthly_fee_usd)} every month while you keep the number.</p>
            </dl>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={buy.isPending} onClick={() => setConfirming(false)}>Cancel</Button>
            <Button disabled={buy.isPending} onClick={() => buy.mutate()}>
              {buy.isPending && <Loader2 className="size-4 mr-2 animate-spin" />}Order now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

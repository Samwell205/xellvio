import { createFileRoute, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Check, Gift, Lock, PackageCheck, Truck } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import giftBox from "@/assets/gift-box-2027.jpg.asset.json";
import { locationRegions } from "@/lib/business-location";
import {
  GIFT_COUNTRIES, GIFT_ITEMS, GIFT_STATUS_LABEL, SHIRT_COLORS, SHIRT_SIZES, giftClaimSchema, type GiftStatus,
} from "@/lib/gift-claims";
import { claimGift, getGiftInvite } from "@/lib/gift-claims.functions";

const inviteQuery = (token: string) =>
  queryOptions({ queryKey: ["gift-invite", token], queryFn: () => getGiftInvite({ data: { token } }) });

export const Route = createFileRoute("/gift/$token")({
  loader: async ({ context, params }) => {
    const invite = await context.queryClient.ensureQueryData(inviteQuery(params.token));
    if (!invite) throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Your appreciation gift — Xellvio" },
      { name: "description", content: "A private page for claiming your Xellvio Customer Appreciation 2027 gift package." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Your appreciation gift — Xellvio" },
      { property: "og:description", content: "A thank-you from the Xellvio team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GiftPage,
  notFoundComponent: () => (
    <Shell>
      <Notice title="This gift link isn't valid">
        Please open the link exactly as it appears in your invitation email. If it still doesn't work, reply to that
        email and we'll help.
      </Notice>
    </Shell>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <Shell>
      <Notice title="We couldn't open your gift page">
        {error instanceof Error && error.message ? "Please refresh the page to try again." : "Please try again in a moment."}
      </Notice>
    </Shell>
  ),
});

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4">
          <Logo />
          <span className="shrink-0 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-accent-foreground">
            Customer Appreciation 2027
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:py-14">{children}</main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        <Lock className="mr-1 inline size-3" aria-hidden="true" />
        This page is private to you. Xellvio uses your details only to prepare and deliver your gift.
      </footer>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
      <Gift className="mx-auto size-8 text-primary" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-bold">{title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

function GiftPage() {
  const { token } = Route.useParams();
  const { data: invite } = useSuspenseQuery(inviteQuery(token));
  if (!invite) return null;

  return (
    <Shell>
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Happy New Year</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            {invite.claimed ? `Thank you, ${invite.firstName}.` : `${invite.firstName}, this one is for you.`}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            {invite.displayName} is one of Xellvio's top three customers. To say thank you for your loyalty and trust,
            we've prepared an exclusive appreciation gift package, personalized for you.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium">
            <Check className="size-4 text-primary" aria-hidden="true" />
            Completely complimentary, including delivery
          </p>
        </div>
        <img
          src={giftBox.url}
          alt="The Xellvio appreciation gift package in a blue gift box: a T-shirt, cap, tumbler, notebook with pen and an appreciation letter"
          width={1536}
          height={1024}
          fetchPriority="high"
          className="aspect-[3/2] w-full rounded-3xl border border-border object-cover"
        />
      </section>

      <section className="mt-14" aria-labelledby="inside">
        <h2 id="inside" className="font-display text-2xl font-bold">Inside your package</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {GIFT_ITEMS.map((item, i) => (
            <li key={item.name} className="rounded-2xl border border-border bg-card p-4">
              <span className="text-xs font-semibold text-primary">0{i + 1}</span>
              <p className="mt-2 font-semibold leading-snug">{item.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        {invite.claimed ? <Claimed invite={invite} /> : <ClaimForm token={token} firstName={invite.firstName} />}
      </section>
    </Shell>
  );
}

const STEPS: { status: GiftStatus; icon: typeof Check }[] = [
  { status: "claimed", icon: Check },
  { status: "preparing", icon: Gift },
  { status: "shipped", icon: Truck },
  { status: "delivered", icon: PackageCheck },
];

function Claimed({ invite }: { invite: NonNullable<Awaited<ReturnType<typeof getGiftInvite>>> }) {
  const reached = STEPS.findIndex((s) => s.status === invite.status);
  return (
    <div className="rounded-3xl border border-border bg-card p-6 sm:p-10" data-testid="gift-claimed">
      <h2 className="font-display text-2xl font-bold">Your gift is confirmed</h2>
      <p className="mt-2 text-muted-foreground">
        We have your details and sent a confirmation to your email. This gift has been claimed, so the form is now closed.
      </p>
      <ol className="mt-8 grid gap-3 sm:grid-cols-4">
        {STEPS.map((s, i) => {
          const done = i <= reached;
          return (
            <li key={s.status} aria-current={i === reached ? "step" : undefined}
              className={`flex items-center gap-3 rounded-2xl border p-4 ${done ? "border-primary bg-primary-soft" : "border-border"}`}>
              <span className={`grid size-9 shrink-0 place-items-center rounded-full ${done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                <s.icon className="size-4" aria-hidden="true" />
              </span>
              <span className={`min-w-0 text-sm font-semibold ${done ? "text-accent-foreground" : "text-muted-foreground"}`}>{GIFT_STATUS_LABEL[s.status]}</span>
            </li>
          );
        })}
      </ol>
      <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
        <Detail label="Name on your gifts" value={invite.customName} />
        <Detail label="T-shirt" value={invite.shirtColor && invite.shirtSize ? `${invite.shirtColor}, size ${invite.shirtSize}` : null} />
        <Detail label="Delivering to" value={[invite.city, invite.country].filter(Boolean).join(", ") || null} />
        {(invite.carrier || invite.trackingNumber) && (
          <Detail label="Tracking" value={[invite.carrier, invite.trackingNumber].filter(Boolean).join(" · ")} />
        )}
      </dl>
      {invite.trackingUrl && (
        <Button asChild className="mt-6"><a href={invite.trackingUrl} target="_blank" rel="noopener noreferrer">Track your package</a></Button>
      )}
      <p className="mt-6 text-sm text-muted-foreground">Need to change something? Reply to your confirmation email before your package ships.</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-semibold [overflow-wrap:anywhere]">{value ?? "—"}</dd>
    </div>
  );
}

type FormState = {
  fullName: string; customName: string; shirtSize: string; shirtColor: string; addressLine1: string;
  addressLine2: string; city: string; region: string; postalCode: string; country: string; phone: string;
};
const EMPTY: FormState = {
  fullName: "", customName: "", shirtSize: "", shirtColor: "", addressLine1: "", addressLine2: "",
  city: "", region: "", postalCode: "", country: "", phone: "",
};
const FIELD_LABEL: Record<keyof FormState, string> = {
  fullName: "your full name", customName: "the name for your gifts", shirtSize: "a T-shirt size", shirtColor: "a T-shirt color",
  addressLine1: "your street address", addressLine2: "the second address line", city: "your city", region: "your state or region",
  postalCode: "your postal code", country: "your country", phone: "a phone number the courier can reach you on",
};

function ClaimForm({ token, firstName }: { token: string; firstName: string }) {
  const qc = useQueryClient();
  const submit = useServerFn(claimGift);
  const [f, setF] = useState<FormState>(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);
  // The button works only once the page is interactive, so an early press can never reload the page and lose typed details.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const set = (key: keyof FormState) => (value: string) => setF((prev) => ({ ...prev, [key]: value }));
  const regions = locationRegions(f.country);

  const claim = useMutation({
    mutationFn: (claim: ReturnType<typeof giftClaimSchema.parse>) => submit({ data: { token, claim } }),
    onSuccess: async (res) => {
      if (!res.ok && res.reason === "not_found") setProblem("This gift link is no longer valid.");
      await qc.invalidateQueries({ queryKey: ["gift-invite", token] });
    },
    onError: () => setProblem("We couldn't save your details. Please try again."),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setProblem(null);
    const parsed = giftClaimSchema.safeParse(f);
    if (!parsed.success) {
      const key = parsed.error.issues[0]?.path[0] as keyof FormState | undefined;
      setProblem(`Please add ${key ? FIELD_LABEL[key] : "the missing details"}.`);
      return;
    }
    claim.mutate(parsed.data);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-3xl border border-border bg-card p-6 sm:p-10">
      <h2 className="font-display text-2xl font-bold">Claim your gift, {firstName}</h2>
      <p className="mt-2 text-muted-foreground">It takes about a minute. We'll personalize your package and deliver it to the address you choose.</p>

      <Group title="Personalize it">
        <Field id="fullName" label="Full name" value={f.fullName} onChange={set("fullName")} autoComplete="name" />
        <Field id="customName" label="Name to put on your gifts" value={f.customName} onChange={set("customName")} maxLength={24} hint="Up to 24 characters, exactly as you want it to appear." />
      </Group>

      <Group title="Your T-shirt">
        <Choice label="Size" options={SHIRT_SIZES} value={f.shirtSize} onChange={set("shirtSize")} />
        <Choice label="Color" options={SHIRT_COLORS} value={f.shirtColor} onChange={set("shirtColor")}
          swatch={(o) => <span aria-hidden="true" className={`size-4 rounded-full border border-border ${o === "Black" ? "bg-black" : "bg-white"}`} />} />
      </Group>

      <Group title="Where should we send it?">
        <div className="space-y-2">
          <Label htmlFor="country">Country</Label>
          <Select value={f.country} onValueChange={(v) => setF((p) => ({ ...p, country: v, region: "" }))}>
            <SelectTrigger id="country" className="h-11" aria-label="Country"><SelectValue placeholder="Choose a country…" /></SelectTrigger>
            <SelectContent className="max-h-72">{GIFT_COUNTRIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {regions.length > 0 ? (
          <div className="space-y-2">
            <Label htmlFor="region">State / region</Label>
            <Select value={f.region} onValueChange={set("region")}>
              <SelectTrigger id="region" className="h-11" aria-label="State / region"><SelectValue placeholder="Choose a state / region…" /></SelectTrigger>
              <SelectContent className="max-h-72">{regions.map((r) => <SelectItem key={r.name} value={r.name}>{r.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        ) : (
          <Field id="region" label="State / region" value={f.region} onChange={set("region")} autoComplete="address-level1" />
        )}
        <Field id="addressLine1" label="Street address" value={f.addressLine1} onChange={set("addressLine1")} autoComplete="address-line1" />
        <Field id="addressLine2" label="Apartment, suite, etc. (optional)" value={f.addressLine2} onChange={set("addressLine2")} autoComplete="address-line2" />
        <Field id="city" label="City" value={f.city} onChange={set("city")} autoComplete="address-level2" />
        <Field id="postalCode" label="Postal code / ZIP" value={f.postalCode} onChange={set("postalCode")} autoComplete="postal-code" />
        <Field id="phone" label="Phone number" type="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" hint="For the courier, in case they need to reach you." />
      </Group>

      {problem && <p role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{problem}</p>}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={!ready || claim.isPending}>{claim.isPending ? "Saving…" : "Claim my gift"}</Button>
        <p className="min-w-0 text-sm text-muted-foreground">You can claim once — please check your details before you submit.</p>
      </div>
    </form>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="mt-8 border-t border-border pt-6">
      <legend className="float-left mb-4 w-full text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</legend>
      <div className="clear-both grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Field({ id, label, value, onChange, hint, type = "text", autoComplete, maxLength }: {
  id: string; label: string; value: string; onChange: (v: string) => void; hint?: string; type?: string; autoComplete?: string; maxLength?: number;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="h-11"
        {...(autoComplete ? { autoComplete } : {})} {...(maxLength ? { maxLength } : {})} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Choice({ label, options, value, onChange, swatch }: {
  label: string; options: readonly string[]; value: string; onChange: (v: string) => void; swatch?: (option: string) => ReactNode;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium" id={`choice-${label}`}>{label}</p>
      <div role="radiogroup" aria-labelledby={`choice-${label}`} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
            className={`inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${value === o ? "border-primary bg-primary-soft text-accent-foreground" : "border-border hover:bg-muted"}`}>
            {swatch?.(o)}{o}
          </button>
        ))}
      </div>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import * as CountryFlags from "country-flag-icons/react/3x2";
import { toast } from "sonner";
import { Check, CheckCircle2, ChevronDown, Clock, Loader2, Phone, X } from "lucide-react";
import { GuidedHeading, GuidedShell } from "@/components/guided/GuidedShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { COUNTRIES, COUNTRY_BY_ISO } from "@/lib/countries";
import { senderIdError } from "@/lib/sender-id-rules";
import { contactError, countryPath, privacyError, splitCountries } from "@/lib/sms-guided-setup";
import { getSmsGuidedSetup, saveSmsGuidedSetup } from "@/lib/sms-guided-setup.functions";
import { saveCustomSenderId } from "@/lib/sender-setup.functions";

export const Route = createFileRoute("/_authenticated/app/sms-start")({
  head: () => ({
    meta: [
      { title: "Set up text messaging — Xellvio" },
      { name: "description", content: "Choose your countries, contact, privacy policy and sender name, one step at a time." },
      { property: "og:title", content: "Set up text messaging — Xellvio" },
      { property: "og:description", content: "Choose your countries, contact, privacy policy and sender name, one step at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SmsStartPage,
});

function CountryFlag({ iso }: { iso: string }) {
  const Flag = CountryFlags[iso.toUpperCase() as keyof typeof CountryFlags];
  return Flag ? <Flag aria-hidden="true" data-testid={`country-flag-${iso}`} className="inline-block h-4 w-6 shrink-0 rounded-xs object-cover ring-1 ring-border/50" /> : null;
}
const countryName = (iso: string) => COUNTRY_BY_ISO[iso]?.name ?? iso;

type StepKey = "countries" | "contact" | "privacy" | "sender";
type Result = { senderName: string[]; number: string[]; skipped: string[]; savedName: string | null };

function SmsStartPage() {
  const qc = useQueryClient();
  const loadFn = useServerFn(getSmsGuidedSetup);
  const saveFn = useServerFn(saveSmsGuidedSetup);
  const saveSenderFn = useServerFn(saveCustomSenderId);
  const saved = useQuery({ queryKey: ["sms-guided-setup"], queryFn: () => loadFn() });

  const [index, setIndex] = useState(0);
  const [countries, setCountries] = useState<string[]>([]);
  const [contact, setContact] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [privacyUrl, setPrivacyUrl] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [senderName, setSenderName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const restricted = saved.data?.restricted ?? [];
  useEffect(() => {
    const d = saved.data;
    if (!d) return;
    setCountries(d.countries.filter((cc) => countryPath(cc, d.restricted) !== "unavailable"));
    setContact({ firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone });
    setPrivacyUrl(d.privacyPolicyUrl);
    setSenderName(d.senderName);
  }, [saved.data]);

  const split = useMemo(() => splitCountries(countries, restricted), [countries, restricted]);
  const needsNumber = split.number.length > 0;
  const needsSenderName = split.sender_name.length > 0;
  const steps: StepKey[] = needsSenderName || countries.length === 0
    ? ["countries", "contact", "privacy", "sender"]
    : ["countries", "contact", "privacy"];
  const step = steps[Math.min(index, steps.length - 1)] ?? "countries";
  const last = index >= steps.length - 1;

  function problem(): string | null {
    if (step === "countries") return countries.length === 0 ? "Choose at least one country to continue." : null;
    if (step === "contact") return contactError(contact);
    if (step === "privacy") return privacyError(privacyUrl, acknowledged, needsNumber);
    return senderIdError(senderName);
  }

  async function finish() {
    setBusy(true);
    try {
      const res = await saveFn({
        data: { countries, ...contact, privacyPolicyUrl: privacyUrl.trim(), acknowledged },
      });
      let savedName: string | null = null;
      let ready = res.senderName;
      let skipped = res.skipped;
      if (res.senderName.length > 0) {
        const s = await saveSenderFn({ data: { senderId: senderName, countries: res.senderName } });
        savedName = s.senderId;
        ready = s.countries;
        skipped = [...skipped, ...s.skipped];
      }
      qc.invalidateQueries({ queryKey: ["sender-assets"] });
      qc.invalidateQueries({ queryKey: ["account"] });
      qc.invalidateQueries({ queryKey: ["sms-guided-setup"] });
      setResult({ senderName: ready, number: res.number, skipped, savedName });
    } catch (e) {
      const message = e instanceof Error ? e.message : "We couldn't save your setup. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  function next() {
    const p = problem();
    setError(p);
    if (p) return;
    if (last) void finish();
    else setIndex((i) => i + 1);
  }

  const exit = (
    <Button asChild variant="outline" size="sm">
      <Link to="/app/setup-sms">Exit</Link>
    </Button>
  );

  if (saved.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    );
  }
  if (saved.isError) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-5 text-center">
        <div>
          <p className="font-semibold">We couldn't open the setup.</p>
          <p className="mt-1 text-sm text-muted-foreground">Please try again, or ask your business owner for access.</p>
          <Button className="mt-5" onClick={() => saved.refetch()}>Try again</Button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <GuidedShell title="Set up text messaging" step={steps.length} total={steps.length} exit={exit}>
        <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <CheckCircle2 className="size-7" />
        </span>
        <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">Your text messaging setup is saved.</h1>
        <div className="mt-8 space-y-4">
          {result.senderName.length > 0 && (
            <ResultRow
              icon={<CheckCircle2 className="size-5 text-success" />}
              title={`Ready to send as ${result.savedName ?? "your sender name"}`}
              text={result.senderName.map(countryName).join(", ")}
            />
          )}
          {result.number.length > 0 && (
            <ResultRow
              icon={<Phone className="size-5 text-primary" />}
              title="One more step: a verified number"
              text={`${result.number.map(countryName).join(", ")} can only be texted from a verified number. Choose one on the next screen; sending starts once it is approved.`}
            />
          )}
          {result.skipped.length > 0 && (
            <ResultRow
              icon={<Clock className="size-5 text-muted-foreground" />}
              title="Not available yet"
              text={`${result.skipped.map(countryName).join(", ")} — we left these out for now.`}
            />
          )}
        </div>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          {result.number.length > 0 ? (
            <Button asChild size="lg"><Link to="/app/setup-sms">Get a verified number</Link></Button>
          ) : (
            <Button asChild size="lg"><Link to="/app/campaigns/new">Create my first campaign</Link></Button>
          )}
          <Button asChild size="lg" variant="outline"><Link to="/app">Go to my dashboard</Link></Button>
        </div>
      </GuidedShell>
    );
  }

  return (
    <GuidedShell
      title="Set up text messaging"
      step={index + 1}
      total={steps.length}
      onBack={index > 0 ? () => { setError(null); setIndex((i) => i - 1); } : undefined}
      onNext={next}
      nextLabel={last ? "Finish setup" : "Continue"}
      busy={busy}
      exit={exit}
      wide={step === "privacy" || step === "sender"}
    >
      {step === "countries" && (
        <>
          <GuidedHeading
            eyebrow="Countries"
            title="Where will you send text messages?"
            text="Each country has its own rules. We'll show you what each one needs before you send."
          />
          <CountryPicker value={countries} onChange={(v) => { setCountries(v); setError(null); }} restricted={restricted} />
          {needsNumber && (
            <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              {split.number.map(countryName).join(" and ")} can only be texted from a verified number. We'll guide you to one at the end.
            </p>
          )}
        </>
      )}

      {step === "contact" && (
        <>
          <GuidedHeading
            eyebrow="Company contact"
            title="Who should we keep updated?"
            text="This person receives every approval update and alert about your text messaging."
          />
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField id="first-name" label="First name" value={contact.firstName} onChange={(v) => setContact({ ...contact, firstName: v })} autoComplete="given-name" />
              <TextField id="last-name" label="Last name" value={contact.lastName} onChange={(v) => setContact({ ...contact, lastName: v })} autoComplete="family-name" />
            </div>
            <TextField id="contact-email" label="Email" type="email" value={contact.email} onChange={(v) => setContact({ ...contact, email: v })} hint="Follow-up information is sent to this address." autoComplete="email" />
            <TextField id="contact-phone" label="Mobile phone number" type="tel" value={contact.phone} onChange={(v) => setContact({ ...contact, phone: v })} placeholder="+44 7700 900123" hint="Include the country code." autoComplete="tel" />
          </div>
        </>
      )}

      {step === "privacy" && (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <div>
            <GuidedHeading
              eyebrow="Privacy policy"
              title="Add your privacy policy"
              text="It tells subscribers how your business stores and shares their details, including phone numbers."
            />
            <TextField
              id="privacy-url"
              label={needsNumber ? "Privacy policy link" : "Privacy policy link (optional)"}
              value={privacyUrl}
              onChange={setPrivacyUrl}
              placeholder="https://yourbusiness.com/privacy"
              hint="Must be a public page on your website."
            />
            <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
              <Checkbox className="mt-0.5" checked={acknowledged} onCheckedChange={(v) => setAcknowledged(v === true)} />
              <span>I'll keep my privacy policy up to date with the laws and guidelines that apply to my text messages.</span>
            </label>
            {!needsNumber && (
              <p className="mt-5 text-sm text-muted-foreground">
                No policy yet? You can continue and add it later in Settings.
              </p>
            )}
          </div>
          <aside className="rounded-2xl border border-border bg-muted/40 p-6">
            <h2 className="text-lg font-semibold">What phone networks look for</h2>
            <p className="mt-1 text-sm text-muted-foreground">Wording they check before approving a number.</p>
            <Accordion type="single" collapsible className="mt-3">
              <AccordionItem value="sharing">
                <AccordionTrigger className="text-left">Mobile details and consent are not shared for marketing</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  State plainly that phone numbers and text-message consent are never shared with or sold to third parties or affiliates for marketing.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="data">
                <AccordionTrigger className="text-left">What you collect and how you use it</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  List the details you collect, such as name and phone number, and explain what you use them for and how someone can ask you to remove them.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </aside>
        </div>
      )}

      {step === "sender" && (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
          <div>
            <GuidedHeading
              eyebrow="Sender name"
              title="Choose the name your customers see"
              text="Your brand name at the top of each message helps customers recognise you straight away."
            />
            <div className="space-y-2">
              <Label htmlFor="sender-name" className="flex flex-wrap items-center gap-2 text-sm font-medium">
                Sender name
                <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                  {split.sender_name.slice(0, 3).map((cc) => <CountryFlag key={cc} iso={cc} />)}
                  {split.sender_name.length > 3 ? ` +${split.sender_name.length - 3}` : ""}
                </span>
              </Label>
              <Input
                id="sender-name"
                className="h-12 text-base"
                value={senderName}
                maxLength={11}
                placeholder="YOURBRAND"
                onChange={(e) => setSenderName(e.target.value.replace(/[^A-Za-z0-9 ]/g, "").replace(/\s+/g, " ").toUpperCase().slice(0, 11))}
              />
              <div className="flex justify-between gap-3 text-xs text-muted-foreground">
                <span>3–11 letters, numbers or spaces, with at least two letters.</span>
                <span className="shrink-0 tabular-nums">{senderName.length}/11</span>
              </div>
            </div>
            <div className="mt-6 space-y-2">
              <Label className="text-sm font-medium">Business name</Label>
              <p className="rounded-lg border border-border bg-muted/40 px-3 py-3 text-sm">{saved.data?.businessName || "—"}</p>
            </div>
            <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
              <li>Customers can't reply to a sender name, so always tell them how to opt out.</li>
              <li>Some phone networks show a neutral name instead of yours.</li>
            </ul>
          </div>
          <PhonePreview name={senderName || "YOURBRAND"} business={saved.data?.businessName || "Your business"} />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </GuidedShell>
  );
}

function ResultRow({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex gap-4 rounded-2xl border border-border bg-card p-5">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

function TextField({
  id, label, value, onChange, hint, placeholder, type, autoComplete,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  hint?: string; placeholder?: string; type?: string; autoComplete?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">{label}</Label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <Input id={id} className="h-12 text-base" value={value} type={type} placeholder={placeholder} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function CountryPicker({
  value, onChange, restricted,
}: { value: string[]; onChange: (v: string[]) => void; restricted: string[] }) {
  const [open, setOpen] = useState(false);
  const toggle = (cc: string) => onChange(value.includes(cc) ? value.filter((x) => x !== cc) : [...value, cc]);
  return (
    <div className="space-y-2">
      <Label id="countries-label" className="text-sm font-medium">Countries</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <div className="flex min-h-12 w-full items-center gap-2 rounded-lg border border-input bg-background px-2 py-1.5 focus-within:ring-2 focus-within:ring-ring">
          <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
            {value.map((cc) => (
              <span key={cc} className="inline-flex items-center gap-1.5 rounded-md bg-muted py-1 pl-2 pr-1 text-sm">
                <CountryFlag iso={cc} />
                {countryName(cc)}
                <button type="button" aria-label={`Remove ${countryName(cc)}`} className="grid size-5 place-items-center rounded hover:bg-background" onClick={() => toggle(cc)}>
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
          <PopoverTrigger asChild>
            <button type="button" aria-labelledby="countries-label" className="flex h-9 shrink-0 items-center gap-1 rounded-md px-2 text-sm text-muted-foreground hover:bg-muted">
              {value.length === 0 ? "Choose countries" : "Add"}
              <ChevronDown className="size-4" />
            </button>
          </PopoverTrigger>
        </div>
        <PopoverContent align="end" className="w-[min(92vw,26rem)] p-0">
          <Command>
            <CommandInput placeholder="Search countries" />
            <CommandList className="max-h-72">
              <CommandEmpty>No country found.</CommandEmpty>
              {COUNTRIES.map((c) => {
                const path = countryPath(c.iso, restricted);
                const picked = value.includes(c.iso);
                return (
                  <CommandItem
                    key={c.iso}
                    value={`${c.name} ${c.iso}`}
                    disabled={path === "unavailable"}
                    onSelect={() => toggle(c.iso)}
                    className="items-start gap-3 py-2.5"
                  >
                    <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded border ${picked ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                      {picked && <Check className="size-3" />}
                    </span>
                    <CountryFlag iso={c.iso} />
                    <span className="min-w-0">
                      <span className="block">{c.name}</span>
                      {path === "number" && <span className="block text-xs text-muted-foreground">Needs a verified number.</span>}
                      {path === "unavailable" && <span className="block text-xs text-muted-foreground">Not available yet.</span>}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function PhonePreview({ name, business }: { name: string; business: string }) {
  return (
    <div className="mx-auto w-64 shrink-0 rounded-[2.25rem] border-8 border-muted bg-background shadow-sm" aria-label="Phone preview">
      <div className="rounded-t-[1.6rem] bg-muted/70 px-4 pb-3 pt-5 text-center">
        <span className="inline-block max-w-full truncate rounded-full bg-background px-4 py-1 text-sm font-semibold">{name}</span>
      </div>
      <div className="min-h-72 space-y-2 px-4 py-5">
        <div className="max-w-[92%] rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-sm leading-relaxed">
          {business}: your order is ready for pickup today. Reply STOP to opt out.
        </div>
        <p className="text-[11px] text-muted-foreground">Preview only</p>
      </div>
      <div className="flex items-center gap-2 rounded-b-[1.6rem] bg-muted/70 px-4 py-3">
        <span className="size-6 rounded-full bg-background" />
        <span className="h-6 flex-1 rounded-full bg-background" />
      </div>
    </div>
  );
}

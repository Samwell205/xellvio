import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AddressAutocomplete } from "@/components/address/AddressAutocomplete";
import type { AddressParts } from "@/lib/address-autocomplete.functions";
import { getCountries } from "libphonenumber-js";
import { locationRegions, stateAfterCountryChange } from "@/lib/business-location";

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const LOCATION_COUNTRIES = getCountries().map((iso) => ({ iso, name: countryNames.of(iso) ?? iso }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

const EMPTY_ADDR: AddressParts = { line1: "", line2: "", city: "", state: "", postcode: "", country: "" };
function parseAddress(saved: string): AddressParts {
  const p = saved.split(",").map((x) => x.trim()).filter(Boolean);
  if (p.length < 3) return { ...EMPTY_ADDR, line1: saved };
  const country = p.pop()!;
  let state = "", postcode = "", city = "";
  if (p.length >= 3) {
    const sz = p.pop()!.split(/\s+/);
    const zipIdx = sz.findIndex((t) => /\d/.test(t));
    if (zipIdx >= 0) { postcode = sz.slice(zipIdx).join(" "); state = sz.slice(0, zipIdx).join(" "); }
    else state = sz.join(" ");
  }
  city = p.pop() ?? "";
  const line1 = p.shift() ?? "";
  return { line1, line2: p.join(", "), city, state, postcode, country };
}
function composeAddress(a: AddressParts) {
  return [a.line1, a.line2, a.city, [a.state, a.postcode].filter((x) => x.trim()).join(" "), a.country]
    .map((x) => x.trim()).filter(Boolean).join(", ");
}
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, MessageSquareText, PanelsTopLeft, Send, Sparkles, UsersRound, Workflow } from "lucide-react";
import { ChoiceCard, GuidedHeading, GuidedShell } from "@/components/guided/GuidedShell";
import { saveBusinessProfile } from "@/lib/account.functions";
import { getGrowthGoal, saveGrowthGoal } from "@/lib/growth-tenant.functions";
import { ONBOARDING_GOALS, type OnboardingGoalKey } from "@/lib/growth/taxonomy";
import { isProfileComplete } from "@/lib/profile-requirements";
import { firstTouch, sessionId, track } from "@/lib/growth/track";
import { readBusinessWebsite } from "@/lib/business-website.functions";
import { BUSINESS_INDUSTRIES, businessWebsiteUrl, fillMissing, type WebsiteDetails } from "@/lib/business-website";

export const Route = createFileRoute("/_authenticated/app/onboarding")({
  head: () => ({ meta: [
    { title: "Set up your business — Xellvio" },
    { name: "description", content: "Complete your Xellvio business details and review your sending setup." },
    { property: "og:title", content: "Set up your business — Xellvio" },
    { property: "og:description", content: "Complete your Xellvio business details and review your sending setup." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: OnboardingPage,
});

type Form = {
  legal_business_name: string;
  business_address: string;
  business_reg_number: string;
  website_url: string;
  privacy_policy_url: string;
  terms_url: string;
  contact_email: string;
  phone: string;
  industry: string;
  team_size: string;
};

const empty: Form = {
  legal_business_name: "",
  business_address: "",
  business_reg_number: "",
  website_url: "",
  privacy_policy_url: "",
  terms_url: "",
  contact_email: "",
  phone: "",
  industry: "",
  team_size: "",
};

const INDUSTRIES = BUSINESS_INDUSTRIES;
const TEAM_SIZES = ["Just me","2–10","11–50","51–200","200+"];
const TOTAL_STEPS = 5;
const GOAL_STEP = 3;

/** Adds https:// when a visitor types a bare address such as "mybusiness.com". */
function withScheme(url: string) {
  const v = url.trim();
  return !v || /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

function OnboardingPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Form>(empty);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const saveProfileFn = useServerFn(saveBusinessProfile);
  const readWebsiteFn = useServerFn(readBusinessWebsite);
  const currentWebsite = useRef("");
  currentWebsite.current = form.website_url;
  const lastRead = useRef("");
  const [websiteSuggestion, setWebsiteSuggestion] = useState<{ details: WebsiteDetails; source: string } | null>(null);
  const [websiteError, setWebsiteError] = useState<string | null>(null);
  const websiteRead = useMutation({
    mutationFn: (url: string) => readWebsiteFn({ data: { url } }),
    retry: false,
    onSuccess: (result, url) => {
      let current: string;
      try { current = businessWebsiteUrl(currentWebsite.current); } catch { return; }
      if (current !== url) return;
      setWebsiteSuggestion(result);
      const d = result.details;
      setForm((f) => fillMissing(f, { legal_business_name: d.legal_business_name, industry: d.industry, contact_email: d.contact_email, phone: d.phone }));
      setAddr((a) => fillMissing(a, { line1: d.line1, line2: d.line2, city: d.city, state: d.state, postcode: d.postcode, country: d.country }));
    },
    onError: (e: Error, url) => {
      try { if (businessWebsiteUrl(currentWebsite.current) === url) setWebsiteError(e.message); } catch { /* website changed */ }
    },
  });
  function readWebsite() {
    if (websiteRead.isPending) return;
    let url: string;
    try { url = businessWebsiteUrl(form.website_url); } catch { return; }
    if (lastRead.current === url) return;
    lastRead.current = url;
    setWebsiteError(null);
    setWebsiteSuggestion(null);
    websiteRead.mutate(url);
  }
  function applyWebsiteDetails() {
    if (!websiteSuggestion) return;
    const d = websiteSuggestion.details;
    setForm((f) => ({ ...f, ...(d.legal_business_name ? { legal_business_name: d.legal_business_name } : {}), ...(d.industry ? { industry: d.industry } : {}), ...(d.contact_email ? { contact_email: d.contact_email } : {}), ...(d.phone ? { phone: d.phone } : {}) }));
    setAddr((a) => {
      const next = { ...a };
      for (const key of Object.keys(a) as Array<keyof AddressParts>) if (d[key]) next[key] = d[key];
      return next;
    });
    toast.success("Website details applied. Review them before saving.");
  }

  const account = useQuery({
    queryKey: ["account"],
    queryFn: async () =>
      (
        await supabase
          .from("accounts")
          .select(
            "id,email,full_name,company,phone,legal_business_name,business_address,business_reg_number,website_url,privacy_policy_url,terms_url,contact_email,onboarding_status,telnyx_phone_number,industry,team_size",
          )
          .maybeSingle()
      ).data,
  });

  const [addr, setAddr] = useState<AddressParts>(EMPTY_ADDR);
  const loaded = useRef(false);
  useEffect(() => {
    const d = account.data;
    if (!d || loaded.current) return;
    loaded.current = true;
    setForm({
      legal_business_name: d.legal_business_name ?? "",
      business_address: d.business_address ?? "",
      business_reg_number: d.business_reg_number ?? "",
      website_url: d.website_url ?? "",
      privacy_policy_url: d.privacy_policy_url ?? "",
      terms_url: d.terms_url ?? "",
      contact_email: d.contact_email ?? d.email ?? "",
      phone: d.phone ?? "",
      industry: d.industry ?? "",
      team_size: d.team_size ?? "",
    });
    if (d.business_address) setAddr(parseAddress(d.business_address));
    // A business whose details are already saved continues from the goal question.
    if (isProfileComplete(d)) setIndex(GOAL_STEP);
  }, [account.data]);
  const setPart = (k: keyof AddressParts) => (v: string) => setAddr((a) => ({ ...a, [k]: v }));
  const set = (k: keyof Form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = useMutation({
    mutationFn: () =>
      saveProfileFn({
        data: { ...form, website_url: withScheme(form.website_url), business_address: composeAddress(addr) },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["account"] });
      qc.invalidateQueries({ queryKey: ["provisioning-status"] });
      qc.invalidateQueries({ queryKey: ["my-session"] });
      track({ event: "onboarding_step_completed", props: { step: "business_profile" } });
      setIndex(GOAL_STEP);
    },
    onError: (e: Error) => {
      setError(e.message);
      toast.error(e.message);
    },
  });

  function problem(): string | null {
    if (index === 0) {
      if (!form.legal_business_name.trim()) return "Enter your business name.";
      if (!/^[^\s.]+\.[^\s]+$/.test(withScheme(form.website_url).replace(/^https?:\/\//i, ""))) return "Enter your website, e.g. mybusiness.com.";
      if (!form.industry) return "Choose the industry that fits best.";
    }
    if (index === 1) {
      const missing = [["street address", addr.line1], ["city", addr.city], ["country", addr.country]].find(([, v]) => !v?.trim());
      if (missing) return `Enter your ${missing[0]}.`;
    }
    if (index === 2) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email.trim())) return "Enter a valid contact email.";
      if (!form.phone.trim()) return "Enter your business phone with its country code.";
    }
    return null;
  }

  function next() {
    const p = problem();
    setError(p);
    if (p) return;
    if (index === 2) save.mutate();
    else setIndex((i) => Math.min(i + 1, TOTAL_STEPS - 1));
  }

  if (account.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    );
  }

  const lastStep = index === TOTAL_STEPS - 1;
  return (
    <GuidedShell
      title="Welcome to Xellvio"
      step={index + 1}
      total={TOTAL_STEPS}
      onBack={index > 0 ? () => { setError(null); setIndex((i) => i - 1); } : undefined}
      onNext={lastStep ? undefined : next}
      nextLabel={index === 2 ? "Save and continue" : "Continue"}
      busy={save.isPending || websiteRead.isPending}
    >
      {index === 0 && (
        <>
          <GuidedHeading
            eyebrow="Your business"
            title="Tell us about your business"
            text="We use this to set up your account and suggest what to do first."
          />
          <div className="space-y-5">
            <Field id="business-name" label="Business name" required v={form.legal_business_name} on={set("legal_business_name")} placeholder="Your registered business name" autoComplete="organization" />
            <Field id="website" label="Website" required v={form.website_url} on={(v) => { set("website_url")(v); setWebsiteSuggestion(null); setWebsiteError(null); }} onBlur={() => readWebsite()} placeholder="mybusiness.com" autoComplete="url" />
            {(websiteRead.isPending || websiteError || websiteSuggestion) && (
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    {websiteRead.isPending && (
                      <p role="status" className="flex items-center text-sm text-muted-foreground">
                        <Loader2 className="mr-2 size-4 animate-spin" />Reading your website to fill in your business details…
                      </p>
                    )}
                    {websiteError && !websiteRead.isPending && <p role="alert" className="text-sm text-destructive">{websiteError}</p>}
                    {websiteSuggestion && !websiteRead.isPending && (
                      <div role="status">
                        <p className="text-sm font-semibold">Website suggestions ready</p>
                        <p className="mt-1 break-all text-xs text-muted-foreground">Read from {websiteSuggestion.source}</p>
                        <dl className="mt-3 space-y-2 text-sm">
                          {[["Business name", websiteSuggestion.details.legal_business_name], ["Industry", websiteSuggestion.details.industry], ["Contact email", websiteSuggestion.details.contact_email], ["Phone", websiteSuggestion.details.phone], ["Address", [websiteSuggestion.details.line1, websiteSuggestion.details.city, websiteSuggestion.details.state, websiteSuggestion.details.postcode, websiteSuggestion.details.country].filter(Boolean).join(", ")]].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="break-words font-medium">{value}</dd></div>)}
                        </dl>
                        <p className="mt-3 text-xs text-muted-foreground">Empty fields were filled. Your existing answers were kept. Check that the business name is your registered name; missing details still need your input.</p>
                        <Button type="button" className="mt-3" variant="outline" onClick={applyWebsiteDetails}>Use website details</Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <PickField label="Industry" v={form.industry} on={set("industry")} options={INDUSTRIES} />
          </div>
        </>
      )}

      {index === 1 && (
        <>
          <GuidedHeading
            eyebrow="Location"
            title="Where is your business based?"
            text="Start typing and pick your address from the list. Phone networks check it before your texts go out."
          />
          <div className="space-y-5">
            <div className="space-y-2">
              <FieldLabel label="Street address" required />
              <AddressAutocomplete value={addr.line1} onChange={setPart("line1")} onPick={(p) => setAddr(p)} placeholder="Start typing, e.g. 221 Baker Street" />
            </div>
            <Field id="address-2" label="Apartment, suite, unit" v={addr.line2} on={setPart("line2")} placeholder="e.g. Suite 4B" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="city" label="City" required v={addr.city} on={setPart("city")} />
              <LocationRegion country={addr.country} v={addr.state} on={setPart("state")} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="postcode" label="Postcode / ZIP" showOptional={false} v={addr.postcode} on={setPart("postcode")} />
              <LocationCountry v={addr.country} on={(country) => setAddr((a) => ({ ...a, country, state: stateAfterCountryChange(a.country, country, a.state) }))} />
            </div>
          </div>
        </>
      )}

      {index === 2 && (
        <>
          <GuidedHeading
            eyebrow="Contact"
            title="How can customers reach you?"
            text="Your details stay private. We only share what phone networks need to approve your messages."
          />
          <div className="space-y-5">
            <Field id="contact-email" label="Contact email" required v={form.contact_email} on={set("contact_email")} type="email" autoComplete="email" />
            <Field id="business-phone" label="Business phone" required v={form.phone} on={set("phone")} placeholder="+1 (212) 555-0142" type="tel" autoComplete="tel" />
            <PickField label="Team size" required={false} v={form.team_size} on={set("team_size")} options={TEAM_SIZES} />
          </div>
        </>
      )}

      {index === GOAL_STEP && <GoalStep />}

      {lastStep && <ReadyStep businessName={form.legal_business_name} />}

      {error && !lastStep && (
        <p role="alert" className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </GuidedShell>
  );
}

function FieldLabel({ label, required, showOptional = true }: { label: string; required?: boolean; htmlFor?: string; showOptional?: boolean }) {
  return (
    <span className="block text-sm font-medium">
      {label}
      {required ? <span className="ml-0.5 text-primary">*</span> : showOptional ? <span className="ml-2 text-xs font-normal text-muted-foreground">Optional</span> : null}
    </span>
  );
}

function Field({
  id, label, required, showOptional, v, on, onBlur, placeholder, type, autoComplete,
}: {
  id: string; label: string; required?: boolean; v: string; on: (v: string) => void;
  placeholder?: string; type?: string; autoComplete?: string;
  onBlur?: () => void;
  showOptional?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}><FieldLabel label={label} required={required} showOptional={showOptional} /></Label>
      <Input id={id} className="h-12 text-base" value={v} onChange={(e) => on(e.target.value)} onBlur={onBlur} placeholder={placeholder} type={type} autoComplete={autoComplete} />
    </div>
  );
}

function LocationRegion({ country, v, on }: { country: string; v: string; on: (v: string) => void }) {
  const regions = locationRegions(country);
  const matched = regions.find((r) => r.name.toLowerCase() === v.trim().toLowerCase() || (r.code && r.code.toLowerCase() === v.trim().toLowerCase()));
  const placeholder = !country ? "Choose a country first…" : regions.length ? "Choose a state / region…" : "No regions listed";
  return (
    <div className="space-y-2">
      <Label htmlFor="region"><FieldLabel label="State / county / region" showOptional={false} /></Label>
      <Select value={matched?.name ?? v} onValueChange={on} disabled={!country || (!regions.length && !v)}>
        <SelectTrigger id="region" className="h-12 text-base" aria-label="State / county / region"><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent className="max-h-72">
          {v && !matched && <SelectItem value={v}>{v}</SelectItem>}
          {regions.map((r) => <SelectItem key={r.name} value={r.name}>{r.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function LocationCountry({ v, on }: { v: string; on: (v: string) => void }) {
  const matched = LOCATION_COUNTRIES.find((c) => c.iso === v.trim().toUpperCase() || c.name.toLowerCase() === v.trim().toLowerCase()
    || (c.iso === "GB" && v.trim().toUpperCase() === "UK") || (c.iso === "US" && v.trim().toUpperCase() === "USA"));
  const selected = matched?.name ?? v;
  return (
    <div className="space-y-2">
      <Label htmlFor="country"><FieldLabel label="Country" required /></Label>
      <Select value={selected} onValueChange={on}>
        <SelectTrigger id="country" className="h-12 text-base" aria-label="Country"><SelectValue placeholder="Choose a country…" /></SelectTrigger>
        <SelectContent className="max-h-72">
          {v && !matched && <SelectItem value={v}>{v}</SelectItem>}
          {LOCATION_COUNTRIES.map((c) => <SelectItem key={c.iso} value={c.name}>{c.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function PickField({ label, v, on, options, required = true }: { label: string; v: string; on: (v: string) => void; options: string[]; required?: boolean }) {
  return (
    <div className="space-y-2">
      <FieldLabel label={label} required={required} />
      <Select value={v} onValueChange={on}>
        <SelectTrigger className="h-12 text-base" aria-label={label}><SelectValue placeholder="Choose…" /></SelectTrigger>
        <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

const GOAL_DETAILS: Record<string, { text: string; icon: typeof Send }> = {
  grow_audience: { text: "Collect new contacts with sign-up forms and imports.", icon: UsersRound },
  send_sms: { text: "Reach customers with text campaigns.", icon: Send },
  landing_pages: { text: "Publish a page that turns visitors into leads.", icon: PanelsTopLeft },
  automation: { text: "Send the right message automatically.", icon: Workflow },
  collect_leads: { text: "Capture enquiries and follow up quickly.", icon: Sparkles },
};

/**
 * Asks what the business wants to achieve. The answer also records how they
 * first found Xellvio, so the growth dashboard can tell which channels bring
 * in real customers.
 */
function GoalStep() {
  const qc = useQueryClient();
  const loadGoal = useServerFn(getGrowthGoal);
  const saveGoal = useServerFn(saveGrowthGoal);
  const goal = useQuery({ queryKey: ["growth-goal"], queryFn: () => loadGoal() });

  const pick = useMutation({
    mutationFn: (key: OnboardingGoalKey) => {
      const t = firstTouch();
      return saveGoal({
        data: { goal: key, session_id: sessionId(), source: t?.source ?? null, medium: t?.medium ?? null, campaign: t?.campaign ?? null },
      });
    },
    onSuccess: () => {
      track({ event: "onboarding_goal_selected" });
      qc.invalidateQueries({ queryKey: ["growth-goal"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const selected = pick.isPending ? pick.variables : goal.data?.goal ?? null;

  return (
    <>
      <GuidedHeading
        eyebrow="Your goal"
        title="What would you like to do first?"
        text="Pick one and we'll point you to the quickest way there. You can change it any time, or skip this step."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {ONBOARDING_GOALS.map((g) => {
          const d = GOAL_DETAILS[g.key];
          const Icon = d?.icon ?? Sparkles;
          return (
            <ChoiceCard
              key={g.key}
              selected={selected === g.key}
              onClick={() => pick.mutate(g.key as OnboardingGoalKey)}
              title={g.label}
              {...(d ? { text: d.text } : {})}
              icon={<Icon className="size-5" />}
            />
          );
        })}
      </div>
    </>
  );
}

function ReadyStep({ businessName }: { businessName: string }) {
  const loadGoal = useServerFn(getGrowthGoal);
  const goal = useQuery({ queryKey: ["growth-goal"], queryFn: () => loadGoal() });
  const match = ONBOARDING_GOALS.find((g) => g.key === goal.data?.goal) ?? null;
  const showMatch = !!match?.href && match.href !== "/app/setup-sms";
  return (
    <>
      <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <CheckCircle2 className="size-7" />
      </span>
      <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {businessName.trim() ? `${businessName.trim()} is ready to go.` : "You're ready to go."}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">
        Your business details are saved. Set up text messaging next so customers see your name when you write to them.
      </p>

      <div className="mt-8 space-y-3">
        <div className="flex flex-col gap-4 rounded-2xl border border-primary/40 bg-primary/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <MessageSquareText className="size-5" />
            </span>
            <div>
              <p className="font-semibold">Set up text messaging</p>
              <p className="mt-1 text-sm text-muted-foreground">Choose your countries and the name customers see. About three minutes.</p>
            </div>
          </div>
          <Button asChild size="lg" className="shrink-0"><Link to="/app/sms-start">Start setup</Link></Button>
        </div>

        {showMatch && match && (
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">{match.label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{match.recommend.join(" · ")}</p>
            </div>
            <Button asChild size="lg" variant="outline" className="shrink-0">
              <a href={match.href} onClick={() => track({ event: "onboarding_recommendation_clicked" })}>Start here</a>
            </Button>
          </div>
        )}
      </div>

      <Button asChild variant="ghost" size="lg" className="mt-6"><Link to="/app">Go to my dashboard</Link></Button>
    </>
  );
}

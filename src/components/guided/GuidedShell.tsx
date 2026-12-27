import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

/**
 * Full-screen, one-question-at-a-time layout shared by the welcome steps and
 * the guided text-messaging setup.
 */
export function GuidedShell({
  title,
  step,
  total,
  onBack,
  onNext,
  nextLabel = "Continue",
  nextDisabled,
  busy,
  exit,
  wide,
  children,
}: {
  title: string;
  step: number;
  total: number;
  onBack?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  nextLabel?: string;
  nextDisabled?: boolean;
  busy?: boolean;
  exit?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto grid h-16 w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5">
          <div className="flex min-w-0 items-center gap-4">
            <Logo className="shrink-0 text-xl" />
            <span className="hidden h-5 w-px shrink-0 bg-border sm:block" aria-hidden />
            <p className="hidden min-w-0 truncate text-sm font-medium sm:block">{title}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground" aria-live="polite">
              Step {step} of {total}
            </span>
            {exit}
          </div>
        </div>
        <div
          className="h-1 w-full bg-muted"
          role="progressbar"
          aria-label={`${title} progress`}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={step}
        >
          <div
            className="h-full rounded-r-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${(step / total) * 100}%` }}
          />
        </div>
      </header>

      <main className="flex-1 px-5 py-10 sm:py-16">
        <div key={step} className={`guided-rise mx-auto w-full ${wide ? "max-w-5xl" : "max-w-2xl"}`}>
          {children}
        </div>
      </main>

      {(onBack || onNext) && (
        <footer className="sticky bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 py-4 pl-5 pr-24">
            {onBack ? (
              <Button type="button" variant="ghost" size="lg" onClick={onBack} disabled={busy}>
                Back
              </Button>
            ) : (
              <span />
            )}
            {onNext && (
              <Button type="button" size="lg" className="min-w-36" onClick={onNext} disabled={nextDisabled || busy}>
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                {nextLabel}
              </Button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}

export function GuidedHeading({ eyebrow, title, text }: { eyebrow?: string; title: string; text?: ReactNode }) {
  return (
    <div className="mb-8">
      {eyebrow && (
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
      )}
      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      {text && <p className="mt-3 text-base leading-relaxed text-muted-foreground">{text}</p>}
    </div>
  );
}

/** A large tappable answer; `selected` shows the brand outline. */
export function ChoiceCard({
  selected,
  onClick,
  title,
  text,
  icon,
  disabled,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  text?: string;
  icon?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition-all disabled:opacity-60 ${
        selected
          ? "border-primary bg-primary/5 ring-2 ring-primary/30"
          : "border-border bg-card hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-sm"
      }`}
    >
      {icon && (
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-xl ${selected ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        {text && <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{text}</span>}
      </span>
    </button>
  );
}

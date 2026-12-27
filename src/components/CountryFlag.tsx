import * as CountryFlags from "country-flag-icons/react/3x2";

/** Country flag artwork (never emoji, which show as letters on some devices). */
export function CountryFlag({ iso, className = "" }: { iso: string; className?: string }) {
  const Flag = CountryFlags[iso.toUpperCase() as keyof typeof CountryFlags];
  return Flag ? (
    <Flag
      aria-hidden="true"
      data-testid={`country-flag-${iso.toUpperCase()}`}
      className={`inline-block h-4 w-6 shrink-0 rounded-xs object-cover ring-1 ring-border/50 ${className}`}
    />
  ) : null;
}

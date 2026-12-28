import { allCountries } from "country-region-data";

const names = new Intl.DisplayNames(["en"], { type: "region" });
const normalized = (value: string) => value.trim().toLowerCase();

export function locationCountryIso(value: string): string | undefined {
  const aliases: Record<string, string> = { uk: "GB", usa: "US" };
  const key = normalized(value);
  return aliases[key] ?? allCountries.find(([name, iso]) =>
    normalized(iso) === key || normalized(name) === key || normalized(names.of(iso) ?? "") === key,
  )?.[1];
}

export function locationRegions(country: string): Array<{ name: string; code: string }> {
  const iso = locationCountryIso(country);
  return (allCountries.find((c) => c[1] === iso)?.[2] ?? [])
    .map(([name, code]) => ({ name, code }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export function stateAfterCountryChange(previousCountry: string, nextCountry: string, state: string): string {
  return locationCountryIso(previousCountry) === locationCountryIso(nextCountry) ? state : "";
}
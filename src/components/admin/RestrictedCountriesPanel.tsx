import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Ban, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRIES } from "@/lib/countries";
import { adminGetRestrictedCountries, adminSaveRestrictedCountries } from "@/lib/intl-numbers.functions";

/** Countries the international route cannot send to yet. Tenants cannot pick them and sends are stopped before they leave. */
export function RestrictedCountriesPanel() {
  const qc = useQueryClient();
  const getFn = useServerFn(adminGetRestrictedCountries);
  const saveFn = useServerFn(adminSaveRestrictedCountries);
  const [pick, setPick] = useState("");
  const q = useQuery({ queryKey: ["admin-restricted-countries"], queryFn: () => getFn() });
  const save = useMutation({
    mutationFn: (countries: string[]) => saveFn({ data: { countries } }),
    onSuccess: (r) => { qc.setQueryData(["admin-restricted-countries"], r); toast.success("Restricted countries saved"); },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });
  const list = q.data?.countries ?? [];
  const name = (cc: string) => COUNTRIES.find((c) => c.iso === cc)?.name ?? cc;
  const options = COUNTRIES.filter((c) => c.iso !== "US" && c.iso !== "CA" && !list.includes(c.iso)).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2"><Ban className="size-4 text-primary" /> Countries not available yet</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Add every country that shows "Sending to this country is restricted" in the international sending account.
          Businesses cannot choose these countries and messages to them are stopped before sending. Remove a country once it is approved.
        </p>
        <div className="max-w-xs">
          <Select
            value={pick}
            onValueChange={(cc) => { setPick(""); save.mutate([...list, cc]); }}
            disabled={q.isLoading || save.isPending}
          >
            <SelectTrigger aria-label="Add a restricted country"><SelectValue placeholder="Add a country…" /></SelectTrigger>
            <SelectContent className="max-h-80">
              {options.map((c) => <SelectItem key={c.iso} value={c.iso}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">No countries are restricted.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {list.map((cc) => (
              <span key={cc} className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs">
                {name(cc)}
                <button
                  type="button"
                  aria-label={`Remove ${name(cc)}`}
                  disabled={save.isPending}
                  onClick={() => save.mutate(list.filter((c) => c !== cc))}
                  className="rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

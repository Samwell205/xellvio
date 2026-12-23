// Number purchase and reply forwarding on the international SMS route.
// Never mention the provider name in tenant-facing UI.
import type { CarrierNumberOffer } from "./intl-numbers-rules";

async function call(path: string, init: { method?: string; body?: unknown; timeoutMs?: number } = {}): Promise<{ status: number; json: any }> {
  const { infobipApiBase, infobipConfigured } = await import("./infobip.server");
  if (!infobipConfigured()) throw new Error("International sending route is not configured.");
  const base = await infobipApiBase();
  const { routeRequest } = await import("./infobip-transport.server");
  const res = await routeRequest(`${base}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `App ${String(process.env["INFOBIP_API_KEY"] ?? "").trim()}`,
      Accept: "application/json",
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    timeoutMs: init.timeoutMs ?? 15000,
  });
  const json: any = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function failure(label: string, status: number, json: any): Error {
  const detail = String(json?.requestError?.serviceException?.text ?? "").slice(0, 200);
  console.error(`[intl-number] ${label} failed`, status, json?.requestError?.serviceException?.messageId, detail);
  const e: any = new Error("Numbers are temporarily unavailable. Please try again shortly.");
  e.carrierStatus = status;
  return e;
}

function toOffer(n: any): CarrierNumberOffer {
  return {
    numberKey: String(n?.numberKey ?? ""),
    number: String(n?.number ?? ""),
    type: String(n?.type ?? ""),
    capabilities: Array.isArray(n?.capabilities) ? n.capabilities.map(String) : [],
    shared: n?.shared === true,
    additionalSetupRequired: n?.additionalSetupRequired !== false,
    setupUsd: Number(n?.price?.setupPrice),
    monthlyUsd: Number(n?.price?.pricePerMonth),
    firstMonthUsd: Number(n?.price?.initialMonthPrice ?? n?.price?.pricePerMonth),
    currency: String(n?.price?.currency ?? ""),
  };
}

export async function listAvailableNumbers(country: string): Promise<CarrierNumberOffer[]> {
  const r = await call(`/numbers/1/numbers/available?country=${encodeURIComponent(country)}&capabilities=SMS&limit=20`);
  if (r.status !== 200) throw failure("availability", r.status, r.json);
  return (Array.isArray(r.json?.numbers) ? r.json.numbers : []).map(toOffer);
}

export async function carrierBalanceUsd(): Promise<number | null> {
  const r = await call("/account/1/balance", { timeoutMs: 8000 });
  if (r.status !== 200 || String(r.json?.currency ?? "") !== "USD") return null;
  const n = Number(r.json?.balance);
  return Number.isFinite(n) ? n : null;
}

export async function purchaseNumber(numberKey: string): Promise<{ numberKey: string; number: string }> {
  const r = await call("/numbers/1/numbers", { method: "POST", body: { numberKey }, timeoutMs: 25000 });
  if (r.status < 200 || r.status >= 300 || !r.json?.numberKey || !r.json?.number) throw failure("purchase", r.status, r.json);
  return { numberKey: String(r.json.numberKey), number: String(r.json.number) };
}

export async function cancelNumber(numberKey: string): Promise<void> {
  const r = await call(`/numbers/1/numbers/${encodeURIComponent(numberKey)}`, { method: "DELETE", timeoutMs: 20000 });
  if ((r.status < 200 || r.status >= 300) && r.status !== 404) throw failure("cancel", r.status, r.json);
}

/** Replies to the number are forwarded to our authenticated inbound endpoint. Safe to repeat. */
export async function forwardRepliesToUs(numberKey: string): Promise<void> {
  const { infobipInboundUrl } = await import("./infobip.server");
  const url = infobipInboundUrl();
  const list = await call(`/numbers/2/numbers/${encodeURIComponent(numberKey)}/sms`);
  if (list.status !== 200) throw failure("reply setup read", list.status, list.json);
  const existing = (Array.isArray(list.json?.configurations) ? list.json.configurations : [])
    .find((c: any) => !c?.keyword);
  const action = { type: "HTTP_FORWARD", url, httpMethod: "POST", contentType: "JSON" };
  if (existing?.action?.type === "HTTP_FORWARD" && existing?.action?.url === url) return;
  const r = existing?.key
    ? await call(`/numbers/2/numbers/${encodeURIComponent(numberKey)}/sms`, { method: "PUT", body: { key: existing.key, action } })
    : await call(`/numbers/2/numbers/${encodeURIComponent(numberKey)}/sms`, { method: "POST", body: { action } });
  if (r.status < 200 || r.status >= 300) throw failure("reply setup", r.status, r.json);
}

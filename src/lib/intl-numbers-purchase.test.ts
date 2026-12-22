import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  balance: 100,
  debitError: null as null | { message: string },
  debits: [] as Array<{ _amount: number }>,
  updates: [] as any[],
  offers: [] as any[],
  purchase: vi.fn(),
  cancel: vi.fn(),
  carrierBalance: 500 as number | null,
  alerts: [] as string[],
}));

vi.mock("@/integrations/supabase/client.server", () => {
  const table = (name: string) => {
    const q: any = {
      select: () => q, eq: () => q, in: () => q, limit: () => q, order: () => q,
      upsert: async () => ({ error: null }), delete: () => q,
      insert: () => (name === "intl_numbers" ? { select: () => ({ single: async () => ({ data: { id: "row-1" }, error: null }) }) } : Promise.resolve({ error: null })),
      update: (v: any) => { if (name === "intl_numbers") s.updates.push(v); return q; },
      maybeSingle: async () => name === "country_rates" ? { data: { active: true }, error: null } : { data: null, error: null },
      then: (r: any) => r({ data: [], error: null }),
    };
    return q;
  };
  return { supabaseAdmin: { from: table, rpc: async (_n: string, args: any) => { if (s.debitError) return { error: s.debitError }; s.debits.push(args); return { error: null }; } } };
});
vi.mock("./local-number.server", () => ({ getBalance: async () => s.balance, notifyAdmins: async (t: string) => { s.alerts.push(t); } }));
vi.mock("./infobip-numbers.server", () => ({
  listAvailableNumbers: async () => s.offers,
  carrierBalanceUsd: async () => s.carrierBalance,
  purchaseNumber: s.purchase,
  cancelNumber: s.cancel,
  forwardRepliesToUs: async () => undefined,
}));

const nl = { numberKey: "KEY1", number: "3197010240139", type: "VIRTUAL_LONG_NUMBER", capabilities: ["SMS"], shared: false, additionalSetupRequired: false, setupUsd: 16, monthlyUsd: 15, firstMonthUsd: 15, currency: "USD" };
const buy = async () => (await import("./intl-numbers.server")).buyIntlNumber({ accountId: "acct", userId: "user", country: "NL" });

beforeEach(() => {
  vi.resetModules();
  Object.assign(s, { balance: 100, debitError: null, debits: [], updates: [], offers: [nl], carrierBalance: 500, alerts: [] });
  s.purchase.mockReset().mockResolvedValue({ numberKey: "KEY1", number: "3197010240139" });
  s.cancel.mockReset().mockResolvedValue(undefined);
});

describe("buying an international two-way number", () => {
  it("buys the number and charges $80 once: $50 one-time plus the first $30 month", async () => {
    await expect(buy()).resolves.toMatchObject({ phone_number: "+3197010240139", replies_ready: true });
    expect(s.purchase).toHaveBeenCalledTimes(1);
    expect(s.debits.map((d) => d._amount)).toEqual([80]);
    expect(s.updates.some((u) => u.status === "active" && u.phone_number === "+3197010240139")).toBe(true);
  });

  it("refuses before buying anything when the business has less than $80", async () => {
    s.balance = 79.99;
    await expect(buy()).rejects.toThrow(/Insufficient balance/);
    expect(s.purchase).not.toHaveBeenCalled();
    expect(s.debits).toEqual([]);
  });

  it("does not sell a number that costs us more than the tenant pays", async () => {
    s.offers = [{ ...nl, monthlyUsd: 35, firstMonthUsd: 35 }];
    await expect(buy()).rejects.toThrow(/No two-way numbers/);
    expect(s.purchase).not.toHaveBeenCalled();
  });

  it("never charges the business when the carrier purchase fails", async () => {
    s.purchase.mockRejectedValue(new Error("carrier down"));
    await expect(buy()).rejects.toThrow(/temporarily unavailable/);
    expect(s.debits).toEqual([]);
    expect(s.updates.some((u) => u.status === "failed")).toBe(true);
  });

  it("does not buy when the carrier account cannot cover the number", async () => {
    s.carrierBalance = 8.13;
    await expect(buy()).rejects.toThrow(/temporarily unavailable/);
    expect(s.purchase).not.toHaveBeenCalled();
    expect(s.debits).toEqual([]);
  });

  it("hands the number back when the payment cannot be taken", async () => {
    s.debitError = { message: "Insufficient balance" };
    await expect(buy()).rejects.toThrow(/Insufficient balance/);
    expect(s.cancel).toHaveBeenCalledWith("KEY1");
    expect(s.updates.some((u) => u.status === "active")).toBe(false);
  });

  it("refuses restricted countries", async () => {
    const { buyIntlNumber } = await import("./intl-numbers.server");
    await expect(buyIntlNumber({ accountId: "acct", userId: "user", country: "GB" })).rejects.toThrow(/not available yet/);
    expect(s.purchase).not.toHaveBeenCalled();
  });
});

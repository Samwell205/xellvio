import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { WHOP_ACCOUNT_ID } from "./whop-payment";
import { readWhopBody, settleWhopPayment, whopCountryAllowed } from "./whop.server";

const mocks = vi.hoisted(() => ({ maybeSingle: vi.fn(), rpc: vi.fn(), notify: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: () => {
    const chain = { select: () => chain, eq: () => chain, maybeSingle: mocks.maybeSingle };
    return chain;
  },
  rpc: mocks.rpc,
} }));
vi.mock("./payment-receipt.server", () => ({ notifyPaymentReceipt: mocks.notify }));

describe("Whop confirmation service", () => {
  const reference = `whp_${"b".repeat(32)}`;
  const order = { id: "saved-order", account_id: "business-a", amount: 25, status: "pending", metadata: { whop_checkout_id: "ch_owned" } };
  const payment = {
    id: "pay_owned", account_id: WHOP_ACCOUNT_ID, status: "paid", currency: "usd", paid_at: "2027-01-01T00:00:00Z",
    checkout_configuration_id: "ch_owned", metadata: { reference, account_id: "business-a", purpose: "credit_topup" },
    subtotal: { amount: "25.00", currency: "usd" }, total: { amount: "25.00", currency: "usd" }, refunded_amount: null,
  };
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("UDC_WHOP_API_KEY", "test-connection");
    vi.stubEnv("LOVABLE_API_KEY", "test-gateway");
    mocks.maybeSingle.mockResolvedValue({ data: order, error: null });
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.notify.mockResolvedValue(undefined);
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => new Response(JSON.stringify(payment))));
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it("re-reads the actual payment before passing saved values to atomic crediting", async () => {
    await settleWhopPayment("pay_owned", reference);
    expect(fetch).toHaveBeenCalledWith("https://connector-gateway.lovable.dev/udc_whop/payments/pay_owned", expect.any(Object));
    expect(mocks.rpc).toHaveBeenCalledWith("settle_whop_topup", {
      _payment_id: order.id, _reference: reference, _transaction_id: "pay_owned", _amount: 25, _checkout_id: "ch_owned",
    });
    expect(mocks.notify).toHaveBeenCalledOnce();
  });
  it("does not notify twice when atomic crediting reports a repeated payment", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: false, error: null });
    await settleWhopPayment("pay_owned", reference);
    await settleWhopPayment("pay_owned", reference);
    expect(mocks.notify).toHaveBeenCalledOnce();
  });
  it("never credits a short or unrelated payment", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ ...payment, total: { amount: "20.00", currency: "usd" } })));
    await settleWhopPayment("pay_owned", reference);
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ ...payment, checkout_configuration_id: "ch_unrelated" })));
    await settleWhopPayment("pay_owned", reference);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
  });
  it("asks for a retry if the checkout row has not finished saving", async () => {
    mocks.maybeSingle.mockResolvedValueOnce({ data: { ...order, metadata: {} }, error: null });
    await expect(settleWhopPayment("pay_owned", reference)).rejects.toThrow("Checkout save still pending");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("does not swallow a crediting failure or issue a receipt", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { message: "temporary failure" } });
    await expect(settleWhopPayment("pay_owned", reference)).rejects.toThrow("Payment credit could not be saved");
    expect(mocks.notify).not.toHaveBeenCalled();
  });
});

describe("Whop business country availability", () => {
  beforeEach(() => { vi.resetAllMocks(); });
  it("refuses Nigerian businesses and allows businesses in other countries", async () => {
    mocks.maybeSingle.mockResolvedValueOnce({ data: { business_address: "Ikeja, Lagos, Nigeria", signup_country: null, last_seen_country: null }, error: null });
    expect(await whopCountryAllowed("business-ng")).toBe(false);
    mocks.maybeSingle.mockResolvedValueOnce({ data: { business_address: "London, United Kingdom", signup_country: "GB", last_seen_country: "GB" }, error: null });
    expect(await whopCountryAllowed("business-gb")).toBe(true);
  });
  it("follows the current location instead of blocking a Nigerian signup permanently", async () => {
    const row = { business_address: "651 N Broad Street Middletown Delaware 19709", signup_country: "NG", last_seen_country: "NG" };
    mocks.maybeSingle.mockResolvedValue({ data: row, error: null });
    expect(await whopCountryAllowed("business-a", "US")).toBe(true);
    expect(await whopCountryAllowed("business-a", "NG")).toBe(false);
    expect(await whopCountryAllowed("business-a", null)).toBe(false);
    mocks.maybeSingle.mockResolvedValue({ data: { ...row, last_seen_country: "US" }, error: null });
    expect(await whopCountryAllowed("business-a", null)).toBe(true);
  });
  it("keeps a Nigerian business address blocked from any location", async () => {
    mocks.maybeSingle.mockResolvedValueOnce({ data: { business_address: "Ikeja, Lagos, Nigeria", last_seen_country: "US" }, error: null });
    expect(await whopCountryAllowed("business-ng", "US")).toBe(false);
  });
  it("does not hide a failed country lookup", async () => {
    mocks.maybeSingle.mockResolvedValueOnce({ data: null, error: { message: "temporary failure" } });
    await expect(whopCountryAllowed("business-a")).rejects.toThrow("Could not confirm payment availability.");
  });
});

describe("bounded Whop notification body", () => {
  it("reads a small body exactly and refuses oversized input", async () => {
    expect(await readWhopBody(new Request("https://example.test", { method: "POST", body: "{}" }))).toBe("{}");
    await expect(readWhopBody(new Request("https://example.test", { method: "POST", body: "x".repeat(262_145) }))).rejects.toThrow("Payload too large");
  });
});
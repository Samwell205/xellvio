import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  restricted: ["GB"] as unknown,
  number: null as null | { phone_number: string; status: string; billing_status: string },
  send: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => {
  const table = (name: string) => {
    const q: any = {
      select: () => q, eq: () => q, in: () => q, neq: () => q, limit: () => q, order: () => q,
      maybeSingle: async () => name === "platform_settings"
        ? { data: state.restricted === undefined ? null : { value: state.restricted }, error: null }
        : name === "intl_numbers" ? { data: state.number, error: null } : { data: null, error: null },
    };
    return q;
  };
  return { supabaseAdmin: { from: table } };
});
vi.mock("./twilio-lines.server", () => ({ activeLineFor: async () => null, sendViaLine: vi.fn() }));
vi.mock("./infobip.server", () => ({ sendViaInfobip: state.send }));
vi.mock("./twilio-line-fees.server", () => ({ overdueLineFeeCached: async () => null }));
vi.mock("./suppression.server", () => ({ assertNotSuppressed: async () => undefined }));

beforeEach(() => {
  vi.resetModules();
  state.restricted = ["GB"];
  state.number = null;
  state.send.mockReset().mockResolvedValue({ id: "xlv-ib-1", parts: 1 });
});

describe("international sending: restricted countries and two-way numbers", () => {
  it("stops a message to a restricted country before it reaches the network", async () => {
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "acct", from: "BRAND", to: "+447542683958", text: "Hello" })).rejects.toThrow(/not available yet/);
    expect(state.send).not.toHaveBeenCalled();
  });

  it("also stops unassigned ranges under a restricted country's dialling code", async () => {
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "acct", from: "BRAND", to: "+447700900123", text: "Hello" })).rejects.toThrow(/not available yet/);
    expect(state.send).not.toHaveBeenCalled();
  });

  it("sends one-way with the business's sender name when it has no number", async () => {
    const { sendMessage } = await import("./telnyx.server");
    await sendMessage({ accountId: "acct", from: "BRAND", to: "+31612345678", text: "Hello" });
    expect(state.send.mock.calls[0]?.[0]).toMatchObject({ to: "+31612345678", senderId: "BRAND" });
  });

  it("sends from the business's paid-up two-way number so customers can reply", async () => {
    state.number = { phone_number: "+3197010240139", status: "active", billing_status: "current" };
    const { sendMessage } = await import("./telnyx.server");
    await sendMessage({ accountId: "acct", from: "BRAND", to: "+31612345678", text: "Hello" });
    expect(state.send.mock.calls[0]?.[0]).toMatchObject({ senderId: "+3197010240139" });
  });

  it("falls back to one-way while the number's monthly fee is unpaid", async () => {
    state.number = { phone_number: "+3197010240139", status: "active", billing_status: "past_due" };
    const { sendMessage } = await import("./telnyx.server");
    await sendMessage({ accountId: "acct", from: "BRAND", to: "+31612345678", text: "Hello" });
    expect(state.send.mock.calls[0]?.[0]).toMatchObject({ senderId: "BRAND" });
  });

  it("refuses to send from the number itself while its fee is unpaid", async () => {
    state.number = { phone_number: "+3197010240139", status: "active", billing_status: "past_due" };
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "acct", from: "+3197010240139", to: "+31612345678", text: "Hello" })).rejects.toThrow(/monthly fee/);
    expect(state.send).not.toHaveBeenCalled();
  });

  it("allows a country again once the admin removes it from the restricted list", async () => {
    state.restricted = [];
    const { sendMessage } = await import("./telnyx.server");
    await sendMessage({ accountId: "acct", from: "BRAND", to: "+447542683958", text: "Hello" });
    expect(state.send).toHaveBeenCalledTimes(1);
  });
});

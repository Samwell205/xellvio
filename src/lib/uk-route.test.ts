import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: { email: "samueldurosinmi69@gmail.com", email_confirmed_at: "2026-10-20T16:56:00Z" } as { email: string; email_confirmed_at?: string },
  line: { sid: "ACsub", token: "tok", from: "+18663617865" } as null | { sid: string; token: string; from: string },
  ukLine: { sid: "ACuk", token: "uktok" } as null | { sid: string; token: string },
  lineSend: vi.fn(),
  infobip: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => {
  const table = () => {
    const q: any = { select: () => q, eq: () => q, in: () => q, neq: () => q, limit: () => q, order: () => q, maybeSingle: async () => ({ data: null, error: null }) };
    return q;
  };
  return { supabaseAdmin: { from: table, auth: { admin: { getUserById: async () => ({ error: null, data: { user: state.user } }) } } } };
});
vi.mock("./twilio-lines.server", () => ({ activeLineFor: async () => state.line, sendViaLine: state.lineSend }));
vi.mock("./uk-subaccount.server", () => ({ ukLineFor: async () => state.ukLine }));
vi.mock("./infobip.server", () => ({ sendViaInfobip: state.infobip }));
vi.mock("./twilio-line-fees.server", () => ({ overdueLineFeeCached: async () => null }));
vi.mock("./suppression.server", () => ({ assertNotSuppressed: async () => undefined }));

beforeEach(() => {
  vi.resetModules();
  state.user = { email: "samueldurosinmi69@gmail.com", email_confirmed_at: "2026-10-20T16:56:00Z" };
  state.line = { sid: "ACsub", token: "tok", from: "+18663617865" };
  state.ukLine = { sid: "ACuk", token: "uktok" };
  state.lineSend.mockReset().mockResolvedValue({ id: "SM" + "a".repeat(32), parts: 1 });
  state.infobip.mockReset().mockResolvedValue({ id: "xlv-ib-1", parts: 1 });
});

describe("UK texts for the one chosen business", () => {
  it("sends that business's UK text from its own separate UK account, not its USA number account", async () => {
    const { sendMessage } = await import("./telnyx.server");
    await sendMessage({ accountId: "samuel", from: "TOMMY", to: "+447542683958", text: "Hello" });
    expect(state.lineSend).toHaveBeenCalledTimes(1);
    expect(state.lineSend.mock.calls[0]?.[0]).toMatchObject({ sid: "ACuk", token: "uktok", from: "TOMMY" });
    expect(state.lineSend.mock.calls[0]?.[0]?.sid).not.toBe("ACsub");
    expect(state.infobip).not.toHaveBeenCalled();
  });

  it("never borrows the USA number account when the UK account is missing", async () => {
    state.ukLine = null;
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "samuel", from: "TOMMY", to: "+447542683958", text: "Hello" })).rejects.toThrow(/not set up/);
    expect(state.lineSend).not.toHaveBeenCalled();
    expect(state.infobip).not.toHaveBeenCalled();
  });

  it("keeps the UK closed for every other business", async () => {
    state.user = { email: "someone@example.com", email_confirmed_at: "2026-10-20T16:56:00Z" };
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "other", from: "BRAND", to: "+447542683958", text: "Hello" })).rejects.toThrow(/not available yet/);
    expect(state.lineSend).not.toHaveBeenCalled();
    expect(state.infobip).not.toHaveBeenCalled();
  });

  it("does not open the UK for an unverified copy of the email", async () => {
    state.user = { email: "samueldurosinmi69@gmail.com" };
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "fake", from: "BRAND", to: "+447542683958", text: "Hello" })).rejects.toThrow(/not available yet/);
    expect(state.lineSend).not.toHaveBeenCalled();
  });

  it("leaves the business's other countries on the international route", async () => {
    const { sendMessage } = await import("./telnyx.server");
    await sendMessage({ accountId: "samuel", from: "SAMWELL", to: "+31612345678", text: "Hello" });
    expect(state.infobip).toHaveBeenCalledTimes(1);
    expect(state.lineSend).not.toHaveBeenCalled();
  });

  it("never falls back to another route when the UK send is refused", async () => {
    state.lineSend.mockRejectedValue(Object.assign(new Error("Dedicated number refused the message"), { lineStatus: 400, lineCode: 21612 }));
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "samuel", from: "SAMWELL", to: "+447542683958", text: "Hello" })).rejects.toMatchObject({ telnyxCode: "TW21612" });
    expect(state.infobip).not.toHaveBeenCalled();
  });

  it("needs a sender name", async () => {
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "samuel", from: "+18663617865", to: "+447542683958", text: "Hello" })).rejects.toThrow(/sender name/);
    expect(state.lineSend).not.toHaveBeenCalled();
  });

  it("lifts the UK restriction only for that business", async () => {
    const { restrictedFor } = await import("./uk-route");
    expect(restrictedFor(["GB", "NG"], true)).toEqual(["NG"]);
    expect(restrictedFor(["GB", "NG"], false)).toEqual(["GB", "NG"]);
  });
});

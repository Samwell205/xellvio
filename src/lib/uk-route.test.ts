import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: { email: "samueldurosinmi69@gmail.com", email_confirmed_at: "2026-10-20T16:56:00Z" } as { email: string; email_confirmed_at?: string },
  line: { sid: "ACsub", token: "tok", from: "+18663617865" } as null | { sid: string; token: string; from: string },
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
vi.mock("./infobip.server", () => ({ sendViaInfobip: state.infobip }));
vi.mock("./twilio-line-fees.server", () => ({ overdueLineFeeCached: async () => null }));
vi.mock("./suppression.server", () => ({ assertNotSuppressed: async () => undefined }));

beforeEach(() => {
  vi.resetModules();
  state.user = { email: "samueldurosinmi69@gmail.com", email_confirmed_at: "2026-10-20T16:56:00Z" };
  state.line = { sid: "ACsub", token: "tok", from: "+18663617865" };
  state.lineSend.mockReset().mockResolvedValue({ id: "SM" + "a".repeat(32), parts: 1 });
  state.infobip.mockReset().mockResolvedValue({ id: "xlv-ib-1", parts: 1 });
});

describe("UK texts for the one chosen business", () => {
  it("sends that business's UK text from its own approved number account under its sender name", async () => {
    const { sendMessage } = await import("./telnyx.server");
    await sendMessage({ accountId: "samuel", from: "SAMWELL", to: "+447542683958", text: "Hello" });
    expect(state.lineSend).toHaveBeenCalledTimes(1);
    expect(state.lineSend.mock.calls[0]?.[0]).toMatchObject({ sid: "ACsub", from: "SAMWELL" });
    expect(state.infobip).not.toHaveBeenCalled();
  });

  it("follows that business to a different number account without any code change", async () => {
    state.line = { sid: "ACdifferent", token: "tok2", from: "+18330000000" };
    const { sendMessage } = await import("./telnyx.server");
    await sendMessage({ accountId: "samuel", from: "TOMMY", to: "+447542683958", text: "Hello" });
    expect(state.lineSend.mock.calls[0]?.[0]).toMatchObject({ sid: "ACdifferent", from: "TOMMY" });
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

  it("needs a sender name and an active paid-up number", async () => {
    const { sendMessage } = await import("./telnyx.server");
    await expect(sendMessage({ accountId: "samuel", from: "+18663617865", to: "+447542683958", text: "Hello" })).rejects.toThrow(/sender name/);
    state.line = null;
    await expect(sendMessage({ accountId: "samuel", from: "SAMWELL", to: "+447542683958", text: "Hello" })).rejects.toThrow(/active and paid up/);
    expect(state.lineSend).not.toHaveBeenCalled();
  });

  it("lifts the UK restriction only for that business", async () => {
    const { restrictedFor } = await import("./uk-route");
    expect(restrictedFor(["GB", "NG"], true)).toEqual(["NG"]);
    expect(restrictedFor(["GB", "NG"], false)).toEqual(["GB", "NG"]);
  });
});

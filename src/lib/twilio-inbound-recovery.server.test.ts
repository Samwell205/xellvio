import { describe, expect, it, vi } from "vitest";
import { restoreTwilioInboundMessages, type CarrierInbound } from "./twilio-inbound-recovery.server";

const line = { account_id: "business", subaccount_sid: "AC-owned", phone_number: "+18665550100" };
const message: CarrierInbound = { sid: `SM${"a".repeat(32)}`, account_sid: line.subaccount_sid, direction: "inbound", status: "received", from: "+12025550123", to: line.phone_number, body: "Info ", date_sent: "2026-11-27T18:30:42Z" };
function fixture({ known = false, history = true, failure = false } = {}) {
  const stored: unknown[] = [];
  const db = {
    from(table: string) {
      const q: any = { select: () => q, in: () => q, eq: () => q, not: () => q, order: () => q, limit: () => q,
        then(resolve: (value: unknown) => unknown) {
          return resolve({ data: table === "messages" ? history ? [{ phone_e164: message.from, sent_at: "2026-11-27T16:00:00Z" }] : [] : known ? [{ provider_sid: message.sid }] : [], error: null });
        },
      }; return q;
    },
    rpc: vi.fn(async (_name: string, args: { _messages: unknown[] }) => {
      stored.push(...args._messages);
      return { data: args._messages.map(() => ({ account_id: line.account_id })), error: failure ? new Error("Save failed") : null };
    }),
  };
  return { db, stored };
}
describe("lookup-only incoming SMS recovery", () => {
  it("restores INFO with its original received time and exact business", async () => {
    const f = fixture();
    await expect(restoreTwilioInboundMessages(f.db, line, [message])).resolves.toEqual({ restored: 1, unmatched: 0 });
    expect(f.stored).toEqual([expect.objectContaining({ account_id: "business", body: "Info", created_at: "2026-11-27T18:30:42.000Z", provider_sid: message.sid })]);
    expect(f.db.rpc).toHaveBeenCalledWith("persist_inbound_sms", expect.any(Object));
  });
  it("does not duplicate a reply already saved", async () => {
    const f = fixture({ known: true });
    expect((await restoreTwilioInboundMessages(f.db, line, [message])).restored).toBe(0);
    expect(f.db.rpc).not.toHaveBeenCalled();
  });
  it("rejects another carrier account or destination", async () => {
    const f = fixture();
    await restoreTwilioInboundMessages(f.db, line, [{ ...message, account_sid: "other" }, { ...message, to: "+18665550199" }]);
    expect(f.db.rpc).not.toHaveBeenCalled();
  });
  it("never attributes historical replies without actual sending evidence", async () => {
    const f = fixture({ history: false });
    expect(await restoreTwilioInboundMessages(f.db, line, [message])).toEqual({ restored: 0, unmatched: 1 });
    expect(f.db.rpc).not.toHaveBeenCalled();
  });
  it("does not import machine-loop failures or incomplete messages", async () => {
    const f = fixture();
    await restoreTwilioInboundMessages(f.db, line, [{ ...message, status: "failed", error_code: 30039 }, { ...message, status: "failed", error_code: 30009 }]);
    expect(f.db.rpc).not.toHaveBeenCalled();
  });
  it("recovers a received reply whose forwarding request failed", async () => {
    const f = fixture();
    expect((await restoreTwilioInboundMessages(f.db, line, [{ ...message, status: "failed", error_code: 11200 }])).restored).toBe(1);
  });
  it("does not acknowledge a failed save", async () => {
    const f = fixture({ failure: true });
    await expect(restoreTwilioInboundMessages(f.db, line, [message])).rejects.toThrow("Save failed");
  });
});
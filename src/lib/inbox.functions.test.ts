import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ resolve: vi.fn(), permission: vi.fn(), recovery: vi.fn(), hidden: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => ({ middleware() { return this; }, inputValidator() { return this; }, handler(fn: unknown) { return fn; } }) }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/acting-account.server", () => ({ resolveActingAccount: mocks.resolve, assertPermission: mocks.permission }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.hidden } }));
vi.mock("./twilio-inbound-recovery.server", () => ({ recoverTwilioInboxForAccount: mocks.recovery }));
import { listConversations, syncInboxReplies } from "./inbox.functions";
const handler = listConversations as unknown as (args: { context: { userId: string; supabase: unknown } }) => Promise<Array<{ lastBody: string; lastInboundBody?: string; lastInboundAt?: string }>>;
const sync = syncInboxReplies as unknown as (args: { context: { userId: string } }) => Promise<unknown>;
function query(rows: unknown[], error: Error | null = null) {
  const q: any = { select: () => q, eq: () => q, in: () => q, order: () => q, limit: () => q, then: (resolve: (v: unknown) => unknown) => resolve({ data: rows, error }) }; return q;
}
beforeEach(() => { vi.clearAllMocks(); mocks.resolve.mockResolvedValue({ accountId: "business" }); mocks.hidden.mockImplementation(() => query([])); mocks.recovery.mockResolvedValue({ restored: 1 }); });
describe("inbox reply visibility", () => {
  it("preserves the latest INFO lead after a business sends a follow-up", async () => {
    let threadReads = 0;
    const rows = await handler({ context: { userId: "teammate", supabase: { from: (table: string) => {
      if (table === "messages") return query([]);
      threadReads++;
      return query(threadReads === 1 ? [{ id: "inbound", phone_e164: "+12025550123", body: "INFO", created_at: "2026-11-27T18:00:00Z" }] : [{ phone_e164: "+12025550123", direction: "outbound", body: "Here are the details", created_at: "2026-11-27T18:01:00Z" }]);
    } } } });
    expect(rows[0]).toMatchObject({ lastBody: "Here are the details", lastInboundBody: "INFO", lastInboundAt: "2026-11-27T18:00:00Z" });
  });
  it("surfaces an inbox read error instead of returning a false empty inbox", async () => {
    await expect(handler({ context: { userId: "owner", supabase: { from: () => query([], new Error("Inbox unavailable")) } } })).rejects.toThrow("Inbox unavailable");
  });
  it("syncs only the acting business", async () => {
    await sync({ context: { userId: "teammate" } });
    expect(mocks.recovery).toHaveBeenCalledWith("business");
  });
  it("checks inbox permission before reading carrier history", async () => {
    mocks.permission.mockImplementationOnce(() => { throw new Error("Permission denied"); });
    await expect(sync({ context: { userId: "viewer" } })).rejects.toThrow("Permission denied");
    expect(mocks.recovery).not.toHaveBeenCalled();
  });
});
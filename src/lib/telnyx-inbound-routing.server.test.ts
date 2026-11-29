import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), events: vi.fn(), flow: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from, rpc: mocks.rpc } }));
vi.mock("@/lib/tenant-api.server", () => ({ enqueueTenantWebhook: mocks.events }));
vi.mock("@/lib/flows.server", () => ({ enqueueFlowTriggers: mocks.flow }));
vi.mock("@/lib/automation-engine.server", () => ({ fireAutomationTrigger: vi.fn(), handleInboundForAutomations: vi.fn() }));
vi.mock("@/lib/gorgias.server", () => ({ forwardSmsToGorgias: vi.fn() }));
import { handleTelnyxInboundMessage } from "./telnyx-inbound-routing.server";
const payload = { data: { occurred_at: "2026-11-27T18:30:42Z", payload: { id: `SM${"a".repeat(32)}`, from: { phone_number: "+12025550123" }, to: [{ phone_number: "+18665550100" }], text: "Info" } } };
function fixture({ insertFailure = false, readFailure = false, alreadySaved = false } = {}) {
  mocks.from.mockImplementation((table: string) => {
    const filters: Array<[string, unknown, boolean]> = [];
    const q: any = {
      select: () => q, eq: (key: string, value: unknown) => { filters.push([key, value, true]); return q; },
      neq: (key: string, value: unknown) => { filters.push([key, value, false]); return q; },
      in: () => q, lte: () => q, not: () => q, order: () => q, limit: () => q,
      then(resolve: (result: unknown) => unknown) {
        let rows: Record<string, unknown>[] = table === "tenant_twilio_lines" ? [{ account_id: "business", status: "active" }, { account_id: "former-owner", status: "released" }] : [];
        if (table === "sms_thread_messages" && alreadySaved && !filters.some(([k]) => k === "direction")) rows = [{ account_id: "business" }];
        rows = rows.filter((row) => filters.every(([k, v, equal]) => !(k in row) || (equal ? row[k] === v : row[k] !== v)));
        return resolve({ data: rows, error: readFailure && table === "sender_assets" ? new Error("Read failed") : null });
      },
    }; return q;
  });
  mocks.rpc.mockResolvedValue({ data: [{ account_id: "business" }], error: insertFailure ? new Error("Save failed") : null });
}
beforeEach(() => { vi.clearAllMocks(); fixture(); });
describe("verified inbound reply handling", () => {
  it("routes INFO to the sole current owner despite a released historical line", async () => {
    await handleTelnyxInboundMessage(payload);
    expect(mocks.rpc).toHaveBeenCalledWith("persist_inbound_sms", { _messages: [expect.objectContaining({ account_id: "business", body: "Info" })] });
    expect(mocks.events).toHaveBeenCalledWith("business", "reply.received", payload.data.payload.id, expect.objectContaining({ body: "Info" }));
  });
  it("fails the webhook on an inbox save error, allowing a retry", async () => {
    fixture({ insertFailure: true });
    await expect(handleTelnyxInboundMessage(payload)).rejects.toThrow("Save failed");
    expect(mocks.events).not.toHaveBeenCalled(); expect(mocks.flow).not.toHaveBeenCalled();
  });
  it("does not silently acknowledge a failed ownership read", async () => {
    fixture({ readFailure: true });
    await expect(handleTelnyxInboundMessage(payload)).rejects.toThrow("Read failed");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("does not replay actions for an already saved provider message", async () => {
    fixture({ alreadySaved: true });
    await handleTelnyxInboundMessage(payload);
    expect(mocks.rpc).not.toHaveBeenCalled(); expect(mocks.flow).not.toHaveBeenCalled();
  });
});
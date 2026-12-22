import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("INFOBIP_API_KEY", "test-key");
  vi.stubEnv("INFOBIP_BASE_URL", "test.api.infobip.com");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("international send and receipt handling", () => {
  it("sends once with sender, stable message ID and authenticated delivery callback", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response("ok"))
      .mockResolvedValueOnce(Response.json({ messages: [{ messageId: "xlv-ib-msg-1", status: { groupName: "PENDING" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const { sendViaInfobip, verifyInfobipWebhookToken } = await import("./infobip.server");
    await expect(sendViaInfobip({ to: "+447542683958", text: "Requested update", senderId: "XELLVIO", messageId: "msg-1" })).resolves.toMatchObject({ id: "xlv-ib-msg-1", parts: 1 });
    const opts = fetchMock.mock.calls[1]?.[1];
    const body = JSON.parse(opts.body);
    expect(body.messages[0]).toMatchObject({ from: "XELLVIO", destinations: [{ to: "447542683958", messageId: "xlv-ib-msg-1" }] });
    expect(verifyInfobipWebhookToken(new URL(body.messages[0].notifyUrl).searchParams.get("token"))).toBe(true);
    expect(opts.redirect).toBe("manual");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("looks up new receipts directly without trying the old sending service", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response("ok"))
      .mockResolvedValueOnce(Response.json({ results: [{ messageId: "xlv-ib-msg-1", status: { groupName: "DELIVERED" }, doneAt: "2026-12-22T08:00:00Z" }] }));
    vi.stubGlobal("fetch", fetchMock);
    const { getMessage } = await import("./telnyx.server");
    await expect(getMessage("xlv-ib-msg-1", true)).resolves.toMatchObject({ id: "xlv-ib-msg-1", status: "delivered" });
    expect(fetchMock.mock.calls[1]?.[0]).toContain("/sms/1/logs?messageId=xlv-ib-msg-1");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not treat acceptance as delivery", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("ok"))
      .mockResolvedValueOnce(Response.json({ results: [{ messageId: "xlv-ib-msg-1", status: { groupName: "PENDING" } }] })));
    const { getInfobipReceipt } = await import("./infobip.server");
    expect(await getInfobipReceipt("xlv-ib-msg-1")).toBeNull();
  });

  it("refuses a rejected response without retrying the send", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response("ok"))
      .mockResolvedValueOnce(Response.json({ messages: [{ messageId: "xlv-ib-msg-1", status: { groupName: "REJECTED", id: 5 } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const { sendViaInfobip } = await import("./infobip.server");
    await expect(sendViaInfobip({ to: "+447542683958", text: "Test", senderId: "XELLVIO", messageId: "msg-1" })).rejects.toMatchObject({ telnyxCode: "IB_5" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("preserves rate-limit requeueing rather than retrying inside the send", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response("ok"))
      .mockResolvedValueOnce(Response.json({ requestError: { serviceException: { messageId: "TOO_MANY_REQUESTS" } } }, { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    const { sendViaInfobip } = await import("./infobip.server");
    await expect(sendViaInfobip({ to: "+447542683958", text: "Test", senderId: "XELLVIO", messageId: "msg-1" })).rejects.toMatchObject({ telnyxCode: "10011" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("refuses webhook authentication when no key is configured", async () => {
    vi.stubEnv("INFOBIP_API_KEY", "");
    const { infobipWebhookToken, verifyInfobipWebhookToken } = await import("./infobip.server");
    expect(verifyInfobipWebhookToken(infobipWebhookToken())).toBe(false);
  });

  it("never sends credentials to an unrelated redirect host", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 302, headers: { Location: "https://unrelated.example" } }))
      .mockResolvedValueOnce(Response.json({ messages: [{ messageId: "xlv-ib-msg-1", status: { groupName: "PENDING" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const { sendViaInfobip } = await import("./infobip.server");
    await sendViaInfobip({ to: "+447542683958", text: "Test", senderId: "XELLVIO", messageId: "msg-1" });
    expect(fetchMock.mock.calls[1]?.[0]).toBe("https://test.api.infobip.com/sms/2/text/advanced");
  });
});
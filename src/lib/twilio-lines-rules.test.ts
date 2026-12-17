import { describe, expect, it } from "vitest";
import { fallBackFromOwnLine, mapVerification, ownLineApplies } from "./twilio-lines-rules";
describe("dedicated line routing", () => {
  it("own line for US/Canada text and picture messages", () => {
    expect(ownLineApplies("+17049286912", false)).toBe(true);
    expect(ownLineApplies("+447542683958", false)).toBe(false);
    // Media must ride the business's own line too: the shared route cannot
    // send from that number and rejects it as an invalid source.
    expect(ownLineApplies("+17049286912", true)).toBe(true);
    expect(ownLineApplies("+447542683958", true)).toBe(false);
  });
  it("falls back only on explicit refusal, never timeout or STOP", () => {
    expect(fallBackFromOwnLine({ lineStatus: 400, lineCode: 30007 })).toBe(true);
    expect(fallBackFromOwnLine({})).toBe(false);
    expect(fallBackFromOwnLine({ lineStatus: 400, lineCode: 21610 })).toBe(false);
  });
  it("goes live only on approval", () => {
    expect(mapVerification("TWILIO_APPROVED")).toBe("active");
    expect(mapVerification("PENDING_REVIEW")).toBe("verification_pending");
    expect(mapVerification("TWILIO_REJECTED")).toBe("rejected");
  });
});

import { daysOverdue, lineFeeOverdue, lineFeeRemovalAt, overdueNoticeStage } from "./twilio-lines-rules";
describe("monthly number fee", () => {
  it("blocks sending only while a held number has an unpaid fee", () => {
    expect(lineFeeOverdue({ status: "active", billing_status: "past_due", phone_number: "+18335550100" })).toBe(true);
    expect(lineFeeOverdue({ status: "active", billing_status: "current", phone_number: "+18335550100" })).toBe(false);
    expect(lineFeeOverdue({ status: "released", billing_status: "past_due", phone_number: "+18335550100" })).toBe(false);
    expect(lineFeeOverdue(null)).toBe(false);
  });
  it("warns on day 1, day 7, day 23 and day 29", () => {
    expect(overdueNoticeStage(0)).toBe(1);
    expect(overdueNoticeStage(6)).toBe(1);
    expect(overdueNoticeStage(7)).toBe(2);
    expect(overdueNoticeStage(22)).toBe(2);
    expect(overdueNoticeStage(23)).toBe(3);
    expect(overdueNoticeStage(28)).toBe(3);
    expect(overdueNoticeStage(29)).toBe(4);
  });
  it("removes the number 30 days after the fee first went unpaid", () => {
    expect(lineFeeRemovalAt("2026-12-01T00:00:00Z").toISOString()).toBe("2026-12-31T00:00:00.000Z");
    expect(daysOverdue("2026-12-01T00:00:00Z", new Date("2026-12-17T12:00:00Z"))).toBe(16);
  });
});

import { describe, it, expect } from "vitest";
import { appealRefusal, appealState, approvalMatches, isContentCheckRefusal, statusAfterApproval, TEST_CONTENT_BLOCK_PREFIX } from "./content-appeal-rules";
import { approvedTemplateCovers, isPersonalizationOnlyBlock } from "./content-scanner";

const body = "EINDEJAARSACTIE! 2 voor 80";
const blocked = { status: "blocked_content", message_body: body, media_url: null };
const base = { campaign: blocked, plannedMessages: 0, accountSuspended: false, rows: [] };

describe("requesting a review of a blocked campaign", () => {
  it("allows a campaign the content check blocked before sending", () => {
    expect(appealRefusal(base)).toBeNull();
  });
  it("refuses campaigns that were not blocked, already started, or on a held account", () => {
    expect(appealRefusal({ ...base, campaign: { ...blocked, status: "draft" } })).toMatch(/content check/);
    expect(appealRefusal({ ...base, plannedMessages: 12 })).toMatch(/already started/);
    expect(appealRefusal({ ...base, accountSuspended: true })).toMatch(/cannot send/);
  });
  it("allows one request per message: not while pending, not after a rejection", () => {
    const row = (status: string) => ({ kind: "appeal", status, message_text: body, media_url: null });
    expect(appealRefusal({ ...base, rows: [row("pending")] })).toMatch(/already waiting/);
    expect(appealRefusal({ ...base, rows: [row("rejected")] })).toMatch(/declined/);
    expect(appealState([row("rejected")], { ...blocked, message_body: "new wording" })).toBe("none");
  });
});

describe("admin approval", () => {
  const approved = { kind: "appeal", status: "approved", message_text: body, media_url: null };
  it("covers only the exact message and picture the admin read", () => {
    expect(approvalMatches(approved, blocked)).toBe(true);
    expect(approvalMatches(approved, { ...blocked, message_body: body + " extra" })).toBe(false);
    expect(approvalMatches(approved, { ...blocked, media_url: "https://x/y.png" })).toBe(false);
  });
  it("is not granted by a pending, rejected or ordinary screening entry", () => {
    expect(approvalMatches({ ...approved, status: "pending" }, blocked)).toBe(false);
    expect(approvalMatches({ ...approved, status: "rejected" }, blocked)).toBe(false);
    expect(approvalMatches({ ...approved, kind: "screening" }, blocked)).toBe(false);
  });
  it("sends immediately unless the business scheduled a later time", () => {
    const now = Date.parse("2026-12-22T10:00:00Z");
    expect(statusAfterApproval({ send_mode: "now", schedule_at: null }, now)).toBe("queued");
    expect(statusAfterApproval({ send_mode: "scheduled", schedule_at: "2026-12-22T09:00:00Z" }, now)).toBe("queued");
    expect(statusAfterApproval({ send_mode: "scheduled", schedule_at: "2026-12-23T09:00:00Z" }, now)).toBe("scheduled");
  });
});

describe("sending an approved template", () => {
  const tpl = "{{first_name}}: Buy guns today. STOP";
  it("lets the approved wording through but not wording a contact's details add", () => {
    expect(approvedTemplateCovers(tpl, "Sam: Buy guns today. STOP")).toBe(true);
    expect(approvedTemplateCovers("{{first_name}}: Hi STOP", "Concealed Carry Handgun Training: Hi STOP")).toBe(false);
    expect(isPersonalizationOnlyBlock(tpl, "Sam: Buy guns today. STOP", true)).toBe(false);
    for (const name of ["Buy cocaine online", "casino free spins deposit bonus", "Fireworks for sale", "fuck you", "Buy guns and ammo", "Buy vodka now"]) {
      const rendered = `${name}: Buy guns today. STOP`;
      expect(approvedTemplateCovers(tpl, rendered), name).toBe(false);
      expect(isPersonalizationOnlyBlock(tpl, rendered, true), name).toBe(true);
      expect(isPersonalizationOnlyBlock(tpl, rendered), name).toBe(false);
    }
  });
});

describe("a test text refused by the content check", () => {
  it("is recognised so the builder can offer a review, and other failures are not", () => {
    expect(isContentCheckRefusal(`${TEST_CONTENT_BLOCK_PREFIX} Reason: no opt-out. Risk score 80/100.`)).toBe(true);
    expect(isContentCheckRefusal("Daily test limit reached (5/day).")).toBe(false);
    expect(isContentCheckRefusal("Your sending has been suspended by an admin. Contact support.")).toBe(false);
    expect(isContentCheckRefusal(undefined)).toBe(false);
  });
});

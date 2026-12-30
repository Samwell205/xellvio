import { describe, expect, it } from "vitest";
import { sellerRefusal } from "./marketplace-rules";

const ok = { onboarding_status: "active", suspended_at: null, sending_suspended_at: null };

describe("who may start selling", () => {
  it("allows a business in good standing with a completed profile", () => {
    expect(sellerRefusal(ok)).toBeNull();
    expect(sellerRefusal({ ...ok, onboarding_status: "profile_complete" })).toBeNull();
  });
  it("refuses a signed-in user without a business of their own", () => {
    expect(sellerRefusal(null)).toMatch(/business owner/);
  });
  it("refuses suspended businesses and businesses under a sending hold", () => {
    expect(sellerRefusal({ ...ok, suspended_at: "2026-12-01T00:00:00Z" })).toMatch(/suspended/);
    expect(sellerRefusal({ ...ok, onboarding_status: "suspended" })).toMatch(/suspended/);
    expect(sellerRefusal({ ...ok, sending_suspended_at: "2026-12-01T00:00:00Z" })).toMatch(/under review/);
  });
  it("refuses a business that has not completed its profile", () => {
    expect(sellerRefusal({ ...ok, onboarding_status: "signup" })).toMatch(/business profile/);
  });
});

import { describe, expect, it } from "vitest";
import { adminStatusAllowed, canClaimGift, giftClaimSchema, GIFT_TOKEN, safeTrackingUrl } from "./gift-claims";

const valid = {
  fullName: "Drey Johnny", customName: "DREY", shirtSize: "L", shirtColor: "Black",
  addressLine1: "12 Allen Avenue", addressLine2: "", city: "Ikeja", region: "Lagos",
  postalCode: "100271", country: "Nigeria", phone: "0803 123 4567",
};

describe("gift claims", () => {
  it("accepts a complete claim", () => {
    expect(giftClaimSchema.safeParse(valid).success).toBe(true);
  });
  it("requires every delivery detail the customer is asked for", () => {
    for (const key of ["fullName", "customName", "addressLine1", "city", "region", "postalCode", "country", "phone"] as const) {
      expect(giftClaimSchema.safeParse({ ...valid, [key]: " " }).success, key).toBe(false);
    }
  });
  it("only offers the listed T-shirt sizes and colours", () => {
    expect(giftClaimSchema.safeParse({ ...valid, shirtSize: "5XL" }).success).toBe(false);
    expect(giftClaimSchema.safeParse({ ...valid, shirtColor: "Navy" }).success).toBe(false);
  });
  it("rejects a phone number that cannot be real for the shipping country", () => {
    expect(giftClaimSchema.safeParse({ ...valid, phone: "12345" }).success).toBe(false);
    expect(giftClaimSchema.safeParse({ ...valid, country: "Atlantis" }).success).toBe(false);
  });
  it("lets a gift be claimed only once", () => {
    expect(canClaimGift({ claimed_at: null })).toBe(true);
    expect(canClaimGift({ claimed_at: "2027-01-02T10:00:00Z" })).toBe(false);
  });
  it("keeps delivery progress for claimed gifts only", () => {
    expect(adminStatusAllowed(false, "shipped")).toBe(false);
    expect(adminStatusAllowed(true, "shipped")).toBe(true);
    expect(adminStatusAllowed(true, "invited")).toBe(false);
  });
  it("accepts only unguessable links and secure tracking links", () => {
    expect(GIFT_TOKEN.test("a".repeat(64))).toBe(true);
    expect(GIFT_TOKEN.test("abc")).toBe(false);
    expect(safeTrackingUrl("https://www.dhl.com/track?id=1")).toContain("https://www.dhl.com");
    expect(safeTrackingUrl("javascript:alert(1)")).toBeNull();
  });
});

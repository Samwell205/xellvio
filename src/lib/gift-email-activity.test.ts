import { describe, expect, it } from "vitest";
import { giftEmailActivityLabel, matchingGiftEmail } from "./gift-email-activity";

describe("gift email activity", () => {
  it("never calls an untracked invitation unread", () => {
    expect(giftEmailActivityLabel("delivered", false)).toBe("Open tracking unavailable for this invitation");
    expect(giftEmailActivityLabel("delivered", true)).toBe("No open reported — this does not mean unread");
  });
  it("only reports opens or clicks from actual email events", () => {
    expect(giftEmailActivityLabel("opened", true)).toBe("Open reported");
    expect(giftEmailActivityLabel("clicked", true)).toBe("Link click reported");
    expect(giftEmailActivityLabel(null, null)).not.toBe("Open reported");
  });
  it("matches only the exact recipient, invitation subject and send window", () => {
    const email = { id: "one", to: ["buyer@example.com"], subject: "Happy New Year — a thank-you gift from Xellvio is waiting for you", created_at: "2027-01-01T10:21:05Z" };
    expect(matchingGiftEmail([email], "buyer@example.com", "2027-01-01T10:21:02Z")?.id).toBe("one");
    expect(matchingGiftEmail([email], "other@example.com", "2027-01-01T10:21:02Z")).toBeNull();
    expect(matchingGiftEmail([email], "buyer@example.com", "2027-01-01T10:00:00Z")).toBeNull();
    expect(matchingGiftEmail([email, email], "buyer@example.com", "2027-01-01T10:21:02Z")).toBeNull();
  });
});
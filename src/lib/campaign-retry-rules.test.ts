import { describe, expect, it } from "vitest";
import { campaignRetryRefusal } from "./campaign-retry-rules";

describe("campaignRetryRefusal", () => {
  it("refuses retries on a campaign blocked for content", () => {
    expect(campaignRetryRefusal("blocked_content")).toMatch(/blocked for a content violation/);
  });
  it("refuses retries on a cancelled campaign", () => {
    expect(campaignRetryRefusal("cancelled")).toMatch(/cancelled/);
  });
  it("allows retries on a finished campaign", () => {
    expect(campaignRetryRefusal("sent")).toBeNull();
    expect(campaignRetryRefusal("failed")).toBeNull();
  });
});

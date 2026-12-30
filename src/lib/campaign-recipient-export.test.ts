import { describe, expect, it } from "vitest";
import { optedOutRecipientRows, RECIPIENT_EXPORT_FILTERS } from "./campaign-recipient-export";

describe("campaign opt-out export", () => {
  it("offers an opted-out export filter", () => {
    expect(RECIPIENT_EXPORT_FILTERS).toContain("opted_out");
  });

  it("exports only recipient numbers that actually opted out", () => {
    const rows = [
      { phone_e164: "+14155550111", status: "delivered" },
      { phone_e164: "+14155550222", status: "delivered" },
      { phone_e164: "+14155550333", status: "failed" },
    ];

    const result = optedOutRecipientRows(rows, new Set(["+14155550111", "+14155550333"]));

    expect(result.map((row) => row.phone_e164)).toEqual(["+14155550111", "+14155550333"]);
    expect(rows).toHaveLength(3);
  });
});

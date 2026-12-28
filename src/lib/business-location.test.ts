import { describe, expect, it } from "vitest";
import { locationRegions, stateAfterCountryChange } from "./business-location";

describe("business location choices", () => {
  it("lists only regions of the selected country", () => {
    expect(locationRegions("United States").map((r) => r.name)).toContain("California");
    expect(locationRegions("Nigeria").map((r) => r.name)).toContain("Lagos");
    expect(locationRegions("Nigeria").map((r) => r.name)).not.toContain("California");
    expect(locationRegions("Canada").map((r) => r.name)).toContain("Ontario");
  });
  it("supports country and region abbreviations from address suggestions", () => {
    expect(locationRegions("US").find((r) => r.code === "CA")?.name).toBe("California");
    expect(locationRegions("UK")).toEqual(locationRegions("United Kingdom"));
  });
  it("clears the previous state when the country changes", () => {
    expect(stateAfterCountryChange("United States", "Canada", "California")).toBe("");
    expect(stateAfterCountryChange("US", "United States", "California")).toBe("California");
  });
  it("does not invent regions before a country is selected", () => {
    expect(locationRegions("")).toEqual([]);
  });
});
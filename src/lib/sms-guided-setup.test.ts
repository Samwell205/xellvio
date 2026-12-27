import { describe, expect, it } from "vitest";
import { contactError, countryPath, normalizeContactPhone, privacyError, splitCountries } from "./sms-guided-setup";

describe("guided text-messaging setup rules", () => {
  it("sends the US and Canada to a verified number, never a sender name", () => {
    expect(countryPath("US", [])).toBe("number");
    expect(countryPath("ca", [])).toBe("number");
  });

  it("offers a sender name for open countries", () => {
    expect(countryPath("GB", [])).toBe("sender_name");
    expect(countryPath("NL", [])).toBe("sender_name");
  });

  it("marks registration-only and restricted countries as not available yet", () => {
    expect(countryPath("FR", [])).toBe("unavailable");
    expect(countryPath("DE", ["DE"])).toBe("unavailable");
  });

  it("splits a mixed choice without duplicates", () => {
    expect(splitCountries(["US", "GB", "gb", "FR"], [])).toEqual({
      sender_name: ["GB"],
      number: ["US"],
      unavailable: ["FR"],
    });
  });

  it("requires a full contact with a country-coded phone", () => {
    const ok = { firstName: "West", lastName: "Samuel", email: "west@example.com", phone: "+44 7700 900123" };
    expect(contactError(ok)).toBeNull();
    expect(contactError({ ...ok, lastName: " " })).toMatch(/last name/);
    expect(contactError({ ...ok, email: "west@" })).toMatch(/email/);
    expect(contactError({ ...ok, phone: "12345" })).toMatch(/mobile number/);
    expect(normalizeContactPhone("(212) 555-0142")).toBe("+12125550142");
  });

  it("requires a privacy policy only when a verified number is needed", () => {
    expect(privacyError("", false, false)).toBeNull();
    expect(privacyError("", false, true)).toMatch(/privacy policy/);
    expect(privacyError("http://example.com/privacy", true, true)).toMatch(/https/);
    expect(privacyError("https://example.com/privacy", false, true)).toMatch(/confirm/);
    expect(privacyError("https://example.com/privacy", true, true)).toBeNull();
  });
});

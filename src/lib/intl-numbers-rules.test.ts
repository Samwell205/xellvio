import { describe, expect, it } from "vitest";
import {
  INTL_NUMBER_DUE_NOW_USD, INTL_NUMBER_MONTHLY_USD, INTL_NUMBER_SETUP_USD, intlNumberUsable,
  isSellableOffer, parseRestrictedCountries, pickSellableOffer, type CarrierNumberOffer,
} from "./intl-numbers-rules";

const offer = (o: Partial<CarrierNumberOffer> = {}): CarrierNumberOffer => ({
  numberKey: "KEY1", number: "3197010240139", type: "VIRTUAL_LONG_NUMBER", capabilities: ["SMS"], shared: false,
  additionalSetupRequired: false, setupUsd: 16, monthlyUsd: 15, firstMonthUsd: 15, currency: "USD", ...o,
});

describe("international two-way number pricing", () => {
  it("charges the owner's prices: $50 once and $30 a month, $80 due now", () => {
    expect(INTL_NUMBER_SETUP_USD).toBe(50);
    expect(INTL_NUMBER_MONTHLY_USD).toBe(30);
    expect(INTL_NUMBER_DUE_NOW_USD).toBe(80);
  });

  it("sells a number that costs less than the tenant pays", () => {
    expect(isSellableOffer(offer())).toBe(true);
  });

  it("never sells at or above cost", () => {
    expect(isSellableOffer(offer({ monthlyUsd: 35, firstMonthUsd: 35, setupUsd: 10 }))).toBe(false);
    expect(isSellableOffer(offer({ monthlyUsd: 30 }))).toBe(false);
    expect(isSellableOffer(offer({ setupUsd: 55, monthlyUsd: 25, firstMonthUsd: 25 }))).toBe(false);
  });

  it("never sells numbers that need registration, are shared, or are not SMS long numbers", () => {
    expect(isSellableOffer(offer({ additionalSetupRequired: true }))).toBe(false);
    expect(isSellableOffer(offer({ shared: true }))).toBe(false);
    expect(isSellableOffer(offer({ type: "SHORT_CODE" }))).toBe(false);
    expect(isSellableOffer(offer({ capabilities: ["VOICE"] }))).toBe(false);
    expect(isSellableOffer(offer({ currency: "EUR" }))).toBe(false);
  });

  it("picks the cheapest sellable number and none when all are unsellable", () => {
    const cheap = offer({ numberKey: "CHEAP", setupUsd: 3, monthlyUsd: 3, firstMonthUsd: 3 });
    expect(pickSellableOffer([offer({ monthlyUsd: 40 }), offer(), cheap])?.numberKey).toBe("CHEAP");
    expect(pickSellableOffer([offer({ monthlyUsd: 40 })])).toBeNull();
  });
});

describe("two-way number use and restricted countries", () => {
  it("uses a number only while active and paid", () => {
    expect(intlNumberUsable({ status: "active", billing_status: "current", phone_number: "+3197010240139" })).toBe(true);
    expect(intlNumberUsable({ status: "active", billing_status: "past_due", phone_number: "+3197010240139" })).toBe(false);
    expect(intlNumberUsable({ status: "released", billing_status: "current", phone_number: "+3197010240139" })).toBe(false);
  });

  it("treats the United Kingdom as restricted until the list is saved, and honours a saved list", () => {
    expect(parseRestrictedCountries(null)).toEqual(["GB"]);
    expect(parseRestrictedCountries(["gb", "ng", "bad"])).toEqual(["GB", "NG"]);
    expect(parseRestrictedCountries([])).toEqual([]);
  });
});

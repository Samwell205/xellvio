import { describe, expect, it } from "vitest";
import { shortPaymentCredit } from "./crypto-short-payment";

describe("short crypto payments credit only what arrived", () => {
  it("credits the share received of a $100 top-up", () => {
    expect(shortPaymentCredit({ credits: 100, due: 104.784151, received: 102.784151 })).toBe(98.09);
  });
  it("credits the share received of a $25 top-up", () => {
    expect(shortPaymentCredit({ credits: 25, due: 28.846394, received: 26.846394 })).toBe(23.26);
  });
  it("never credits more than the top-up", () => {
    expect(shortPaymentCredit({ credits: 100, due: 100, received: 150 })).toBe(100);
  });
  it("credits nothing when nothing arrived or the amounts are unknown", () => {
    expect(shortPaymentCredit({ credits: 100, due: 104, received: 0 })).toBe(0);
    expect(shortPaymentCredit({ credits: 100, due: 0, received: 50 })).toBe(0);
  });
});

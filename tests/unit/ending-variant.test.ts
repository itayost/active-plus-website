import { describe, expect, it } from "vitest";
import { endingVariantFor, tasterFor } from "@/lib/payment/ending-variant";

describe("the ending test", () => {
  it("gives the same visitor the same half every time", () => {
    const id = "0b7d4a52-3f55-4c0a-9a6e-6f3b3f1c9a11";
    expect(endingVariantFor(id)).toBe(endingVariantFor(id));
  });
  it("splits close to half", () => {
    let gift = 0;
    for (let i = 0; i < 4000; i++) if (endingVariantFor(crypto.randomUUID()) === "gift7") gift++;
    expect(gift).toBeGreaterThan(1840);
    expect(gift).toBeLessThan(2160);
  });
  it("gives everyone the 7-day gift today, a bare link included", () => {
    expect(tasterFor(true, "any-session")).toBe(false);
    expect(tasterFor(true, null)).toBe(false);
  });
  it("splits, keeps a bare link's own ending, and can be turned off", () => {
    const ids = Array.from({ length: 50 }, (_, i) => `s${i}`);
    const giftId = ids.find((s) => endingVariantFor(s) === "gift7")!;
    const tasterId = ids.find((s) => endingVariantFor(s) === "taster")!;
    expect(tasterFor(true, giftId, "split")).toBe(false);
    expect(tasterFor(true, tasterId, "split")).toBe(true);
    expect(tasterFor(true, null, "split")).toBe(true);
    expect(tasterFor(true, giftId, "page")).toBe(true);
  });
  it("never touches the plans", () => {
    expect(tasterFor(false, "any-session")).toBe(false);
  });
});

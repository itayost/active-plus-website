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
  it("never touches the plans, a bare link or a test that ended", () => {
    const giftId = Array.from({ length: 50 }, (_, i) => `s${i}`).find((s) => endingVariantFor(s) === "gift7")!;
    expect(tasterFor(true, giftId)).toBe(false);
    expect(tasterFor(false, giftId)).toBe(false);
    expect(tasterFor(true, null)).toBe(true);
    expect(tasterFor(true, giftId, false)).toBe(true);
  });
});

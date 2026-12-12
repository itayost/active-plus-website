import { describe, expect, it } from "vitest";
import { endingVariantFor, giftWordingFor } from "@/lib/payment/ending-variant";
import { GIFT_COPY, giftCopyFor, giftStepLabel, offerHeadingFor, TRIAL_COPY } from "@/lib/payment/gift";

const ids = Array.from({ length: 4000 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);

describe("the wording test (owner, 2026-12-12)", () => {
  it("splits about half and half, and the same id always reads the same", () => {
    const trial = ids.filter((id) => giftWordingFor(id) === "trial").length;
    expect(trial / ids.length).toBeGreaterThan(0.45);
    expect(trial / ids.length).toBeLessThan(0.55);
    expect(ids.every((id) => giftWordingFor(id) === giftWordingFor(id))).toBe(true);
  });

  it("is even inside the 7-day half of the ending test", () => {
    const sevenDays = ids.filter((id) => endingVariantFor(id) === "gift7");
    const trial = sevenDays.filter((id) => giftWordingFor(id) === "trial").length;
    expect(trial / sevenDays.length).toBeGreaterThan(0.44);
    expect(trial / sevenDays.length).toBeLessThan(0.56);
  });

  it("reads gift with no session id or with the test off", () => {
    expect(giftWordingFor(null)).toBe("gift");
    expect(ids.every((id) => giftWordingFor(id, false) === "gift")).toBe(true);
  });

  it("says 'ניסיון' only in the trial half and 'מתנה' only in the gift half", () => {
    const words = (copy: object) => JSON.stringify(copy);
    expect(words(TRIAL_COPY)).not.toMatch(/מתנה/);
    expect(words(GIFT_COPY)).not.toMatch(/ניסיון/);
    expect(giftCopyFor("trial").cta).toBe("ל-7 ימי ניסיון");
    expect(giftCopyFor("gift").cta).toBe("ל-7 ימים מתנה");
    expect(offerHeadingFor("trial").headingLead).toBe("7 ימי ניסיון");
    expect(giftStepLabel("gift")).toBe("7 ימים מתנה");
  });

  it("never says 'חינם' or a price", () => {
    expect(JSON.stringify([GIFT_COPY, TRIAL_COPY])).not.toMatch(/חינם|₪|ש"ח/);
  });
});

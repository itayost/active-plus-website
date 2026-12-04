import { describe, expect, it } from "vitest";
import { bandOf, bmiOf, clampTo, HEIGHT, scalePosition, startMetrics, verdictOf, WEIGHT } from "@/lib/funnel/bmi";

describe("bmiOf", () => {
  it("is weight over height squared, one decimal", () => {
    expect(bmiOf(170, 70)).toBe(24.2);
    expect(bmiOf(160, 68)).toBe(26.6);
  });
  it("is null for a missing or out-of-range value", () => {
    expect(bmiOf(undefined, 70)).toBeNull();
    expect(bmiOf(170, undefined)).toBeNull();
    expect(bmiOf(HEIGHT.min - 1, 70)).toBeNull();
    expect(bmiOf(170, WEIGHT.max + 1)).toBeNull();
  });
});

describe("bandOf", () => {
  it("follows the WHO adult bands", () => {
    expect(bandOf(18.4)).toBe("under");
    expect(bandOf(18.5)).toBe("normal");
    expect(bandOf(24.9)).toBe("normal");
    expect(bandOf(25)).toBe("over");
    expect(bandOf(29.9)).toBe("over");
    expect(bandOf(30)).toBe("high");
  });
});

describe("scalePosition and clampTo", () => {
  it("keeps the marker on the scale", () => {
    expect(scalePosition(10)).toBe(0);
    expect(scalePosition(27.5)).toBe(0.5);
    expect(scalePosition(50)).toBe(1);
  });
  it("rounds and keeps a value in its range", () => {
    expect(clampTo(170.6, HEIGHT)).toBe(171);
    expect(clampTo(5, WEIGHT)).toBe(WEIGHT.min);
    expect(clampTo(999, HEIGHT)).toBe(HEIGHT.max);
  });
});

describe("startMetrics (owner, 2026-12-04: open near the person, few moves)", () => {
  it("opens women at 160 cm / 70 kg and men at 173 / 82", () => {
    expect(startMetrics("female", "60_69")).toEqual({ height: 160, weight: 70 });
    expect(startMetrics("male", "50_59")).toEqual({ height: 173, weight: 82 });
  });
  it("is a little lower in the older groups, and women's when the gender is unknown", () => {
    expect(startMetrics("male", "80_plus")).toEqual({ height: 169, weight: 78 });
    expect(startMetrics(undefined, undefined)).toEqual({ height: 160, weight: 70 });
  });
});

describe("verdictOf (owner, 2026-12-04: warmer praise nearer the middle of the green)", () => {
  it("praises most at the middle of 18.5-25 and less towards its edges", () => {
    expect(verdictOf(21.75)).toBe("excellent");
    expect(verdictOf(22.6)).toBe("excellent");
    expect(verdictOf(23.2)).toBe("great");
    expect(verdictOf(24)).toBe("good");
    expect(verdictOf(24.9)).toBe("fine");
    expect(verdictOf(18.6)).toBe("fine");
  });
  it("keeps the band's own words outside the green", () => {
    expect(verdictOf(17)).toBe("under");
    expect(verdictOf(27)).toBe("over");
    expect(verdictOf(33)).toBe("high");
  });
});

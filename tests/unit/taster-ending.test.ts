import { describe, expect, it } from "vitest";
import { COPY } from "@/lib/funnel/copy";
import { endingOf, TASTER_COPY } from "@/lib/payment/gift";

describe("endingOf", () => {
  it("shows the free workout while the office's switch is on, the plans while it is off", () => {
    expect(endingOf(true)).toEqual({ gift: true, taster: true });
    expect(endingOf(false)).toEqual({ gift: false, taster: false });
  });
  it("lets a local preview pick either ending", () => {
    expect(endingOf(false, "taster-claimed")).toEqual({ gift: true, taster: true });
    expect(endingOf(true, "offer")).toEqual({ gift: true, taster: false });
  });
});

describe("the third line", () => {
  it("has a benefit for every goal of the questionnaire", () => {
    const goals = COPY.goals.options.map((o) => o.value).sort();
    expect(Object.keys(TASTER_COPY.goalBenefit).sort()).toEqual(goals);
  });
});

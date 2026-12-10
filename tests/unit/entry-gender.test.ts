import { describe, expect, it } from "vitest";
import { entryState, isEntryGender } from "@/lib/funnel/entry-gender";
import { back, canGoBack } from "@/lib/funnel/machine";
import { isFullscreenPath } from "@/lib/fullscreen";

describe("the women and men ad links", () => {
  it("open on the age question with the gender answered", () => {
    const s = entryState("female");
    expect(s.step).toBe("dob");
    expect(s.answers).toEqual({ gender: "female" });
    expect(entryState("male").answers).toEqual({ gender: "male" });
  });
  it("keep the gender page one step back", () => {
    const s = entryState("male");
    expect(canGoBack(s)).toBe(true);
    expect(back(s).step).toBe("gender");
  });
  it("know only the two genders", () => {
    expect(isEntryGender("female")).toBe(true);
    expect(isEntryGender("other")).toBe(false);
  });
  it("run full screen like the questionnaire", () => {
    expect(isFullscreenPath("/questionnaire/women")).toBe(true);
    expect(isFullscreenPath("/questionnaire/men/")).toBe(true);
  });
});

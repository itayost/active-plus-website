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

import { drawEntryVariant, storedEntryVariant, ENTRY_VARIANT_KEY } from "@/lib/funnel/entry-gender";

function memoryStore() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
}

describe("the ad links' half-and-half test", () => {
  it("draws a path once and keeps it", () => {
    const store = memoryStore();
    expect(storedEntryVariant(store)).toBeNull();
    expect(drawEntryVariant(() => 0.9, store)).toBe("welcome");
    expect(drawEntryVariant(() => 0.1, store)).toBe("welcome");
    expect(storedEntryVariant(store)).toBe("welcome");
  });
  it("splits by the draw", () => {
    expect(drawEntryVariant(() => 0.1, memoryStore())).toBe("direct");
    expect(drawEntryVariant(() => 0.5, memoryStore())).toBe("welcome");
  });
  it("ignores a stored value it does not know", () => {
    const store = memoryStore();
    store.setItem(ENTRY_VARIANT_KEY, "other");
    expect(storedEntryVariant(store)).toBeNull();
    expect(drawEntryVariant(() => 0.1, store)).toBe("direct");
  });
  it("still draws when storage is blocked", () => {
    const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(drawEntryVariant(() => 0.9, blocked)).toBe("welcome");
  });
});

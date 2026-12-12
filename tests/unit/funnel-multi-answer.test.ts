import { describe, expect, it } from "vitest";
import { toggleMulti } from "@/lib/funnel/multi-answer";

describe("toggleMulti", () => {
  it("adds and removes", () => {
    expect(toggleMulti([], "stairs")).toEqual(["stairs"]);
    expect(toggleMulti(["stairs", "carrying"], "stairs")).toEqual(["carrying"]);
  });
  it("keeps none alone", () => {
    expect(toggleMulti(["stairs"], "none")).toEqual(["none"]);
    expect(toggleMulti(["none"], "stairs")).toEqual(["stairs"]);
  });
});

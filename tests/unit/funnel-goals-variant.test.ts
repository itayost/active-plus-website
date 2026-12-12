import { afterEach, describe, expect, it } from "vitest";
import { currentGoalsVariant } from "@/lib/funnel/goals-variant";

describe("currentGoalsVariant", () => {
  afterEach(() => {
    try {
      localStorage.clear();
    } catch {
      // No storage in this environment.
    }
  });

  it("gives every visitor the list, with no draw", () => {
    expect(currentGoalsVariant()).toBe("list");
  });

  it("gives the list even to a phone that drew the photos before", () => {
    try {
      localStorage.setItem("ap.goals_variant", "photo");
    } catch {
      // No storage in this environment: the rule is the same.
    }
    expect(currentGoalsVariant()).toBe("list");
  });
});

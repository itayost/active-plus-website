import { describe, expect, it } from "vitest";
import fixtures from "../fixtures/orchestrator.fixtures.json";
import { cleanOffBranch, clearsHistory, firstStep, indicator, nextStep } from "@/lib/funnel/routing";
import type { Answers, Step } from "@/lib/funnel/types";

/** Walk the funnel the way the app's fixture contract does. Web has no Apple path. */
function walk(answers: Answers): Step[] {
  const seq: Step[] = [firstStep()];
  let step: Step | null = firstStep();
  while ((step = nextStep(step, answers))) seq.push(step);
  return seq;
}

/**
 * The deliberate differences from the apps: the website asks gender, age, goals where
 * the apps ask goals, gender, age (owner, 2026-12-01), and it no longer asks about
 * forgetting (owner, 2026-12-02), and it asks height and weight after the goal's
 * reinforcement (bodyMetrics, website only, owner 2026-12-04). The rest is the same.
 */
function webOrder(appSequence: readonly string[]): string[] {
  const opening = ["goals", "gender", "dob"];
  expect(appSequence.slice(0, 3)).toEqual(opening);
  // After the goal's reinforcement: height and weight, the training preference, then the
  // desired feeling (owner, 2026-12-04).
  const moved = new Set(["memoryForgetfulness", "desiredFeeling", "levelPreview"]);
  const rest = appSequence.slice(3).filter((s) => !moved.has(s));
  const at = rest.indexOf("goalReinforcement") + 1;
  return ["gender", "dob", "goals", ...rest.slice(0, at), "bodyMetrics", "levelPreview", "desiredFeeling", ...rest.slice(at)];
}

describe("routing parity with the app's orchestrator fixtures", () => {
  for (const s of fixtures.scenarios.filter((x) => x.registerEvent === "standard")) {
    it(s.name, () => {
      expect(walk(s.initialAnswers as Answers)).toEqual(webOrder(s.expectedSequence));
    });
  }
});

describe("indicator", () => {
  it("shows the apps' three sections, each restarting after a reinforcement", () => {
    const a: Answers = { functionality_level: "chair_only" };
    const shown = walk(a).flatMap((s) => {
      const bar = indicator(s, a);
      return bar ? [`${bar.label}:${bar.index}/${bar.total}`] : [];
    });
    expect(shown).toEqual([
      "נעים להכיר:1/2", "נעים להכיר:2/2",
      "מכירים אתכם טוב יותר:1/3", "מכירים אתכם טוב יותר:2/3", "מכירים אתכם טוב יותר:3/3",
      "התאמה אישית:1/3", "התאמה אישית:2/3", "התאמה אישית:3/3",
    ]);
    expect(indicator("gender", a)).toBeNull();
    expect(indicator("goalReinforcement", a)).toBeNull();
    expect(indicator("register", a)).toBeNull();
  });
  it("ends the second section on the training preference; the chair questions carry no bar", () => {
    expect(indicator("levelPreview", {})).toMatchObject({ index: 2, total: 3 });
    expect(indicator("desiredFeeling", {})).toMatchObject({ index: 3, total: 3 });
    expect(indicator("bodyMetrics", {})).toMatchObject({ index: 1, total: 3 });
  });
  it("never shows the forgetting question (owner, 2026-12-02)", () => {
    expect(walk({})).not.toContain("memoryForgetfulness");
    expect(nextStep("desiredFeeling", {})).toBe("reinforcement2");
    expect(nextStep("memoryForgetfulness", {})).toBe("levelPreview");
    expect(indicator("memoryForgetfulness", {})).toBeNull();
    for (const step of ["chairRise", "challengeArea", "standingComfort"] as const) {
      expect(indicator(step, { chair_rise_capability: "with_handles" })).toBeNull();
    }
  });
});

describe("branch hygiene", () => {
  it("drops standing_stability when the chair answer is not with_handles", () => {
    expect(cleanOffBranch({ chair_rise_capability: "alone", standing_stability: "seated" })).toEqual({ chair_rise_capability: "alone" });
  });
  it("drops mobility_challenge on the with_handles branch", () => {
    expect(cleanOffBranch({ chair_rise_capability: "with_handles", mobility_challenge: "stairs", standing_stability: "stable" }))
      .toEqual({ chair_rise_capability: "with_handles", standing_stability: "stable" });
  });
  it("does not mutate its input", () => {
    const a: Answers = { chair_rise_capability: "alone", standing_stability: "seated" };
    cleanOffBranch(a);
    expect(a.standing_stability).toBe("seated");
  });
  it("clears history on entering gender (the first question) only", () => {
    expect(firstStep()).toBe("gender");
    expect(clearsHistory("gender")).toBe(true);
    expect(clearsHistory("dob")).toBe(false);
    expect(clearsHistory("goals")).toBe(false);
  });
});

describe("edge cases", () => {
  it("sanity: fixture has exactly 5 standard scenarios", () => {
    const standard = fixtures.scenarios.filter((x) => x.registerEvent === "standard");
    expect(standard.length).toBe(5);
  });

  it("nextStep returns null at payment (terminal step)", () => {
    expect(nextStep("payment", {})).toBeNull();
  });

  it("nextStep returns null for unknown steps instead of wrapping", () => {
    expect(nextStep("bogus" as Step, {})).toBeNull();
  });

  it("cleanOffBranch without chair_rise_capability drops standing_stability, keeps mobility_challenge", () => {
    expect(cleanOffBranch({ standing_stability: "seated", mobility_challenge: "stairs" }))
      .toEqual({ mobility_challenge: "stairs" });
  });
});

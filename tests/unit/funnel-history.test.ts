import { describe, expect, it } from "vitest";
import { restoreHistory, resumeStep } from "@/lib/funnel/history";
import type { Answers } from "@/lib/funnel/types";

const THROUGH_MEMORY: Answers = {
  training_goals: ["strength"],
  gender: "female",
  age_group: "60_69",
  height_cm: 162,
  weight_kg: 70,
  desired_feeling: "daily_energy",
  memory_forgetfulness: "sometimes",
};
const THROUGH_LEVEL: Answers = { ...THROUGH_MEMORY, functionality_level: "balance_issues", daily_challenges: ["stairs"] };

describe("resumeStep", () => {
  it("starts at the gender question when nothing was saved (the entry screen is gone)", () => {
    expect(resumeStep(null, {})).toBe("gender");
    expect(resumeStep("welcome2", { gender: "male" })).toBe("gender");
  });
  it("resumes on the saved step when every earlier answer is present", () => {
    expect(resumeStep("levelPreview", THROUGH_MEMORY)).toBe("levelPreview");
    expect(resumeStep("goalReinforcement", { training_goals: ["cognition"], gender: "male", age_group: "70_79" })).toBe("goalReinforcement");
  });
  it("falls back to the first unanswered question before the saved step", () => {
    expect(resumeStep("frequency", { training_goals: ["strength"], gender: "male" })).toBe("dob");
    expect(resumeStep("frequency", { age_group: "60_69", gender: "male" })).toBe("goals");
    expect(resumeStep("frequency", { age_group: "60_69" })).toBe("gender");
    expect(resumeStep("frequency", { gender: "female" })).toBe("dob");
  });
  it("sends a visitor saved on a chair question (before 2026-11-25) to the training preference", () => {
    expect(resumeStep("standingComfort", { ...THROUGH_MEMORY, chair_rise_capability: "with_handles" })).toBe("levelPreview");
  });
  it("treats an empty pain list as unanswered", () => {
    const full = { ...THROUGH_LEVEL, sedentary_lifestyle: "no", training_frequency_choice: "none", training_barriers: ["no_time"], pain_areas: [] };
    expect(resumeStep("time", full)).toBe("bodyAreas");
  });
  it("sends a saved otp back to register, where a new code can be requested", () => {
    const all = { ...THROUGH_LEVEL, sedentary_lifestyle: "yes", training_frequency_choice: "none", training_barriers: ["no_time"], pain_areas: ["none"], training_time_of_day: "09:00" };
    expect(resumeStep("otp", all)).toBe("register");
  });
  it("never resumes on payment, which is a page of its own", () => {
    const all = { ...THROUGH_LEVEL, sedentary_lifestyle: "yes", training_frequency_choice: "none", training_barriers: ["no_time"], pain_areas: ["none"], training_time_of_day: "09:00" };
    expect(resumeStep("payment", all)).toBe("register");
  });
});

describe("restoreHistory", () => {
  it("is empty on welcome2 and the gender question (the first question clears history)", () => {
    expect(restoreHistory("welcome2", {})).toEqual([]);
    expect(restoreHistory("gender", {})).toEqual([]);
  });
  it("rebuilds the route walked so far", () => {
    expect(restoreHistory("levelPreview", THROUGH_MEMORY)).toEqual([
      "gender", "dob", "goals", "goalReinforcement", "bodyMetrics",
    ]);
    expect(restoreHistory("desiredFeeling", THROUGH_LEVEL)).toEqual([
      "gender", "dob", "goals", "goalReinforcement", "bodyMetrics", "levelPreview", "dailyChallenges",
    ]);
  });
  it("sends a visitor past height and weight without them back to that screen", () => {
    const { height_cm: _h, weight_kg: _w, ...noBody } = THROUGH_MEMORY;
    void _h;
    void _w;
    expect(resumeStep("levelPreview", noBody)).toBe("bodyMetrics");
  });
  it("leaves the plan-building loader out, so back from time reaches the pain screen", () => {
    const all = { ...THROUGH_LEVEL, sedentary_lifestyle: "yes", training_frequency_choice: "none", training_barriers: ["no_time"], pain_areas: ["none"] };
    const history = restoreHistory("time", all);
    expect(history).not.toContain("planBuilding");
    expect(history.slice(-2)).toEqual(["bodyAreas", "painEcho"]);
  });
  it("is empty for a step that is not on the answers' route", () => {
    expect(restoreHistory("challengeArea", THROUGH_LEVEL)).toEqual([]);
  });
});

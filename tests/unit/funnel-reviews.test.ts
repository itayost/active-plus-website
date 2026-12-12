import { describe, expect, it } from "vitest";
import { reviewsFor } from "@/lib/funnel/reviews";

const ids = (a: Parameters<typeof reviewsFor>[0]) => reviewsFor(a).map((r) => r.id);

describe("reviewsFor (owner, 2026-12-12)", () => {
  it("shows a woman two women's reviews and a man the men's", () => {
    expect(ids({ gender: "female" })).toHaveLength(2);
    expect(ids({ gender: "male" })).toEqual(["efraim"]);
  });
  it("puts the review that speaks to the visitor's answers first", () => {
    expect(ids({ gender: "female", training_goals: ["weight_loss"] })[0]).toBe("aviva");
    expect(ids({ gender: "female", desired_feeling: "body_confidence" })[0]).toBe("ilana");
    expect(ids({ gender: "female", desired_feeling: "daily_energy" })[0]).toBe("orly");
  });
  it("never shows a review about the thinking questions", () => {
    for (const g of ["female", "male"] as const) {
      for (const r of reviewsFor({ gender: g }, 5)) expect(r.text).not.toMatch(/חשיבה|שאלות|הראש|המוח|חד/);
    }
  });
});

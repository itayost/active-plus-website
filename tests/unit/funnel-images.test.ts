import { describe, expect, it } from "vitest";
import { stepImages, upcomingImages } from "@/lib/funnel/images";

const srcs = (list: { src: string }[]) => list.map((i) => i.src);

describe("stepImages", () => {
  it("shows the two gender portraits on gender", () => {
    expect(srcs(stepImages("gender", {}))).toEqual(["/img/funnel/app/gender-male.webp", "/img/funnel/app/gender-female.webp"]);
  });

  it("shows the chosen gender's five age photos on dob", () => {
    const list = srcs(stepImages("dob", { gender: "male" }));
    expect(list).toHaveLength(5);
    expect(list.every((s) => s.includes("/age-male-"))).toBe(true);
  });

  it("echoes the goal photo for a woman, and the one men's photo", () => {
    expect(srcs(stepImages("goalReinforcement", { gender: "female", training_goals: ["cognition"] }))).toEqual([
      "/img/funnel/app/goal-female-chess.webp",
    ]);
    expect(srcs(stepImages("goalReinforcement", { gender: "male", training_goals: ["cognition"] }))).toEqual([
      "/img/funnel/app/goal-male.webp",
    ]);
  });

  it("alternates a woman and a man on the age cards if the gender is missing", () => {
    const list = srcs(stepImages("dob", {}));
    expect(list).toHaveLength(5);
    expect(list.map((s) => (s.includes("/age-male-") ? "m" : "f")).join("")).toBe("fmfmf");
  });

  it("has no images on a plain question", () => {
    expect(stepImages("frequency", { gender: "female" })).toEqual([]);
  });
});

describe("upcomingImages", () => {
  it("warms the chosen gender's age photos from the first question", () => {
    expect(srcs(upcomingImages("gender", { gender: "male" }))).toContain("/img/funnel/app/age-male-60-69.webp");
  });

  it("warms the goal photo while the goals question is open", () => {
    expect(srcs(upcomingImages("goals", { gender: "female", training_goals: ["strength"] }))).toContain(
      "/img/funnel/app/goal-female-walk.webp",
    );
  });

  it("skips the large photos while the gender is unknown, so nothing is fetched for the wrong one", () => {
    expect(srcs(upcomingImages("gender", {})).some((s) => s.includes("goal-") || s.includes("reinforcement2"))).toBe(false);
  });

  it("warms the training preference's photos and reinforcement2 from height and weight", () => {
    expect(srcs(upcomingImages("bodyMetrics", { gender: "male" }))).toContain("/img/funnel/level/seated.webp");
    expect(srcs(upcomingImages("desiredFeeling", { gender: "male" }))).toContain("/img/funnel/app/reinforcement2-male.webp");
  });

  it("never lists the current step's own images", () => {
    expect(srcs(upcomingImages("gender", {}))).not.toContain("/img/funnel/app/gender-male.webp");
  });
});

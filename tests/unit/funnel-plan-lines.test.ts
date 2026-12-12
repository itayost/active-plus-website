import { describe, expect, it } from "vitest";
import { planChecklist } from "@/lib/funnel/plan-lines";

const labels = (areas?: string[]) => planChecklist(areas ? { pain_areas: areas } : undefined).map((l) => l.label);

describe("planChecklist", () => {
  it("keeps the owner's three lines when no area hurts", () => {
    expect(labels(["none"])).toEqual(["בודקים את התשובות שלך", "קובעים את התוכנית המדויקת עבורך", "מבצעים דיוקים אחרונים"]);
    expect(labels(undefined)).toHaveLength(3);
  });

  it("names one area in the middle line", () => {
    expect(labels(["knees"])[1]).toBe("מתאימים תרגילים ששומרים על הברך");
  });

  it("joins two or three areas the Hebrew way", () => {
    expect(labels(["knees", "lower_back"])[1]).toBe("מתאימים תרגילים ששומרים על הברך והגב התחתון");
    expect(labels(["neck", "knees", "ankle"])[1]).toBe("מתאימים תרגילים ששומרים על הצוואר, הברך והקרסול");
  });

  it("says 'the areas you marked' past three", () => {
    expect(labels(["neck", "knees", "ankle", "hips"])[1]).toBe("מתאימים תרגילים ששומרים על האזורים שציינת");
  });

  it("keeps the timing marks", () => {
    expect(planChecklist({ pain_areas: ["knees"] }).map((l) => l.at)).toEqual([28, 56, 82]);
  });

  it("names the first daily challenge on the first line", () => {
    expect(planChecklist({ daily_challenges: ["stairs", "carrying"] })[0].label).toBe("מחזקים את הרגליים לעלייה במדרגות");
    expect(planChecklist({ daily_challenges: ["none"] })[0].label).toBe("בודקים את התשובות שלך");
  });

  it("answers the first barrier on the last line, skipping pain when the pain line is there", () => {
    expect(planChecklist({ training_barriers: ["no_time"] })[2].label).toBe("10 דקות ביום");
    expect(planChecklist({ pain_areas: ["knees"], training_barriers: ["pain", "consistency"] })[2].label).toBe("תזכורת כל יום, בשעה שנוחה לך");
    expect(planChecklist({ training_barriers: ["pain"] })[2].label).toBe("תרגילים עדינים לאזורים שכואבים");
  });
});

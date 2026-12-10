import { initialState, type FunnelState } from "./machine";
import { nextStep } from "./routing";

/**
 * The two ad links (owner, 2026-12-10): /questionnaire/women and /questionnaire/men open straight on
 * the age question with the gender already answered. Data from 4.12 to 10.12: the women's ad brought
 * 134 women of 138 who answered, the men's 102 men of 104, so the first question only cost people
 * (56% left on it). The gender page stays one step back, for the few who are not who the ad was for.
 */
export type EntryGender = "female" | "male";

export function isEntryGender(value: unknown): value is EntryGender {
  return value === "female" || value === "male";
}

/** The state an ad link opens in: the step after gender, with gender behind it. */
export function entryState(gender: EntryGender): FunnelState {
  const answers = { gender };
  return {
    ...initialState(),
    step: nextStep("gender", answers) ?? "dob",
    history: ["gender"],
    answers,
  };
}

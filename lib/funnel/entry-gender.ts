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

/**
 * The test on the ad links (owner, 2026-12-10): half land straight on the age question ("direct"),
 * half first see a welcome screen with one photo and one button ("welcome"). Drawn once per browser
 * and kept, so a return visit sees the same path; every funnel event carries it as `entry_variant`,
 * so the office can compare not only who finishes but who they are (age, signup, payment).
 */
export type EntryVariant = "direct" | "welcome";
export const ENTRY_VARIANT_KEY = "ap.funnel.entry_variant";

type Store = Pick<Storage, "getItem" | "setItem">;

function localStore(): Store | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

/** This browser's path, drawn on its first ad-link visit. */
export function drawEntryVariant(random: () => number = Math.random, store: Store | undefined = localStore()): EntryVariant {
  try {
    const kept = store?.getItem(ENTRY_VARIANT_KEY);
    if (kept === "direct" || kept === "welcome") return kept;
  } catch {
    // Storage blocked: draw without keeping.
  }
  const drawn: EntryVariant = random() < 0.5 ? "direct" : "welcome";
  try {
    store?.setItem(ENTRY_VARIANT_KEY, drawn);
  } catch {
    // Not kept; this visit still gets its path.
  }
  return drawn;
}

/** The path this browser was given, if it ever came in through an ad link. */
export function storedEntryVariant(store: Store | undefined = localStore()): EntryVariant | null {
  try {
    const kept = store?.getItem(ENTRY_VARIANT_KEY);
    return kept === "direct" || kept === "welcome" ? kept : null;
  } catch {
    return null;
  }
}

import type { Answers, Step } from "./types";

const onHandlesBranch = (a: Answers) => a.chair_rise_capability === "with_handles";

/**
 * The first page. The website opens on gender, drawn as its entry page (the woman and the
 * man, owner 2026-12-04), then the age group, then goals, the goal's reinforcement and the
 * website-only height and weight (bodyMetrics); the apps still open on goals.
 */
export const firstStep = (): Step => "gender";

/**
 * Mirrors FunnelOrchestrator.nextStep (iOS / Android) for the web's standard (OTP) path.
 * socialProof, aspiration and activityLevel stay in the contract but the apps no longer
 * show them (owner, 2026-10-18), so neither does the web; their arms are kept for parity.
 */
export function nextStep(step: Step, answers: Answers): Step | null {
  switch (step) {
    case "welcome2":
      return "gender";
    case "gender":
      return "dob";
    case "dob":
      return "goals";
    case "goals":
      return "goalReinforcement";
    case "goalReinforcement":
      return "bodyMetrics";
    case "bodyMetrics":
      // Owner, 2026-12-04: height and weight, then how they prefer to train, then the rest.
      return "levelPreview";
    case "desiredFeeling":
      // Owner, 2026-12-02: the forgetting question ("קורה שאת שוכחת דברים?") is out of the
      // website's questionnaire. Since 2026-12-04 it comes after the training preference.
      return "reinforcement2";
    case "memoryForgetfulness":
      // Owner, 2026-11-25: no functional questions ("כשאת קמה מכיסא"); the visitor says how they
      // prefer to train, and that choice is the level. chairRise / challengeArea / standingComfort
      // stay in the contract, unreached.
      return "levelPreview";
    case "socialProof":
      return "aspiration";
    case "aspiration":
      return "activityLevel";
    case "activityLevel":
      return "chairRise";
    case "chairRise":
      return onHandlesBranch(answers) ? "standingComfort" : "challengeArea";
    case "challengeArea":
    case "standingComfort":
      return "levelPreview";
    case "levelPreview":
      // Owner, 2026-12-12: what is hard day to day; the answer shapes the workout's body areas.
      return "dailyChallenges";
    case "dailyChallenges":
      return "desiredFeeling";
    case "reinforcement2":
      return "sedentaryLifestyle";
    case "sedentaryLifestyle":
      return "frequency";
    case "frequency":
      // Owner, 2026-12-12: what stopped them so far; each answer gets its line on planBuilding.
      return "trainingBarriers";
    case "trainingBarriers":
      return "bodyAreas";
    case "bodyAreas":
      // Owner, 2026-12-12: everyone sees what their pain answer means first (was half, lib/funnel/pain-echo).
      return "painEcho";
    case "painEcho":
      return "planBuilding";
    case "planBuilding":
      return "time";
    case "time":
      return "register";
    case "register":
      return "otp";
    case "otp":
      return "payment";
    default:
      return null;
  }
}

/** The caption over each progress section, as the apps write them (StepIndicator). */
export const SECTION_LABELS = ["נעים להכיר", "מכירים אתכם טוב יותר", "התאמה אישית"] as const;

export type Indicator = { index: number; total: number; label: string };

/**
 * The apps' progress sections: each runs up to a reinforcement screen and
 * restarts after it. The second ends on the training preference (2026-11-25); the
 * website's has two screens, since it no longer asks about forgetting (2026-12-02).
 */
function sections(answers: Answers): Step[][] {
  void answers;
  return [
    // The first page draws no bar: it is the entry page (owner, 2026-12-04).
    ["dob", "goals"],
    ["bodyMetrics", "levelPreview", "dailyChallenges", "desiredFeeling"],
    ["sedentaryLifestyle", "frequency", "trainingBarriers", "bodyAreas"],
  ];
}

/** The step's position in its section, or null for screens without a bar. */
export function indicator(step: Step, answers: Answers): Indicator | null {
  const all = sections(answers);
  for (let s = 0; s < all.length; s++) {
    const i = all[s].indexOf(step);
    if (i >= 0) return { index: i + 1, total: all[s].length, label: SECTION_LABELS[s] };
  }
  return null;
}

/** Gender is the first question: nothing before it may be returned to. */
export const clearsHistory = (step: Step) => step === firstStep();

/** Remove the follow-up answer that belongs to the branch the user is no longer on. */
export function cleanOffBranch(answers: Answers): Answers {
  const { standing_stability, mobility_challenge, ...rest } = answers;
  if (onHandlesBranch(answers)) return standing_stability ? { ...rest, standing_stability } : rest;
  return mobility_challenge ? { ...rest, mobility_challenge } : rest;
}

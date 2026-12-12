import { FUNNEL_STEPS, type FunnelStep, type QuestionnaireAnswers } from "./contract.generated";

/**
 * Screens only the website shows (owner, 2026-12-04: height and weight on two sliders, then the
 * BMI). They are not in the apps' contract, so the apps' steps and the Meta step numbers stay.
 */
export const WEB_ONLY_STEPS = ["bodyMetrics", "painEcho"] as const;

/** Every step the website knows: the contract's, then its own. */
export const ALL_STEPS: readonly Step[] = [...FUNNEL_STEPS, ...WEB_ONLY_STEPS];

export type Step = FunnelStep | (typeof WEB_ONLY_STEPS)[number];

/**
 * Height and weight stay in this browser: buildMergePayload drops them and the answer
 * events carry codes only, so they never reach the server (no column holds them).
 */
export type BodyMetrics = { height_cm?: number; weight_kg?: number };

export type Answers = QuestionnaireAnswers & BodyMetrics;

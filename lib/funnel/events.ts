import { ALL_STEPS, type Step } from "./types";

/**
 * Event names match the app's FunnelEventTracker (FitnessForSeniorsApp,
 * ios/.../Views/Funnel: `FunnelEventTracker.shared.track(step: "...")`), so the
 * admin dashboard combines both platforms. Steps the app does not emit a view
 * event for (dob, payment on the website's step list) use "<snake_case_step>_view".
 */
export const VIEW_EVENT: Record<Step, string> = {
  welcome2: "welcome2_view",
  goals: "questionnaire_goals_view",
  gender: "questionnaire_q5_view",
  // The apps ask an age group at the dob step now (AgeGroupView).
  dob: "questionnaire_age_group_view",
  goalReinforcement: "goal_reinforcement_view",
  // Website only (owner, 2026-12-04): height and weight; the values themselves are never sent.
  bodyMetrics: "body_metrics_view",
  socialProof: "social_proof_view",
  aspiration: "questionnaire_aspiration_view",
  desiredFeeling: "questionnaire_desired_feeling_view",
  memoryForgetfulness: "questionnaire_memory_view",
  activityLevel: "activity_level_view",
  chairRise: "questionnaire_chair_rise_view",
  challengeArea: "challenge_area_view",
  standingComfort: "standing_comfort_view",
  levelPreview: "level_preview_view",
  // Owner, 2026-12-12: the two questions that shape the plan.
  dailyChallenges: "questionnaire_daily_challenges_view",
  trainingBarriers: "questionnaire_training_barriers_view",
  reinforcement2: "reinforcement2_view",
  sedentaryLifestyle: "questionnaire_sedentary_view",
  frequency: "training_frequency_view",
  bodyAreas: "questionnaire_q6_view",
  // Website only (owner, 2026-12-12): the half/half screen after the pain question.
  painEcho: "pain_echo_view",
  planBuilding: "plan_build_view",
  time: "questionnaire_q8_view",
  register: "register_view",
  otp: "otp_view",
  payment: "payment_view",
};

/** Action events: the app's names, plus otp_verified (website only). */
export const ACTION_EVENTS = [
  "welcome2_continue",
  "social_proof_continue",
  "goal_reinforcement_continue",
  "level_preview_continue",
  "reinforcement2_continue",
  "pain_echo_continue",
  "plan_build_complete",
  "register_name_submit",
  "register_submit",
  "otp_resend_tap",
  "otp_edit_phone_tap",
  "otp_verified",
  // Owner, 2026-12-14: the gift screen, per device (data.device: android, ios or desktop): the tap on
  // the gift button, the gift claimed, and the hand-off to the store (Android and desktop go to /download).
  "gift_claim_tap",
  "gift_claimed",
  "store_redirect",
  // The download link sent by SMS from a computer (data.result: sent, limit or failed).
  "app_link_sms",
  "questionnaire_answer",
] as const;

export type ActionEvent = (typeof ACTION_EVENTS)[number];
export type FunnelEventName = (typeof VIEW_EVENT)[Step] | ActionEvent;

export const FUNNEL_EVENT_NAMES: ReadonlySet<string> = new Set<string>([
  ...ALL_STEPS.map((step) => VIEW_EVENT[step]),
  ...ACTION_EVENTS,
]);

export const MAX_DATA_BYTES = 2048;
/** Raw request body cap, checked by the route before parsing. */
export const MAX_BODY_BYTES = 4096;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PII_KEYS = new Set(["phone", "full_name", "name"]);

export type ParsedFunnelEvent = {
  sessionId: string;
  /** The event name; stored in funnel_events.step, as the app does. */
  step: string;
  data: Record<string, unknown>;
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isPrimitive = (value: unknown) => value === null || ["string", "number", "boolean"].includes(typeof value);

/** Validates an incoming analytics body. Returns null for anything that must not be stored. */
export function parseFunnelEvent(body: unknown): ParsedFunnelEvent | null {
  if (!isPlainObject(body)) return null;
  const { sessionId, step, data } = body;
  if (typeof sessionId !== "string" || !UUID.test(sessionId)) return null;
  if (typeof step !== "string" || !FUNNEL_EVENT_NAMES.has(step)) return null;
  if (data !== undefined && !isPlainObject(data)) return null;

  const kept = Object.fromEntries(Object.entries(data ?? {}).filter(([key]) => !PII_KEYS.has(key.toLowerCase())));
  if (!Object.values(kept).every(isPrimitive)) return null;
  if (new TextEncoder().encode(JSON.stringify(kept)).length > MAX_DATA_BYTES) return null;
  return { sessionId: sessionId.toLowerCase(), step, data: kept };
}

/** Never sent with an answer: who the person is (name, birth date) and their body (height, weight). */
const NOT_ANSWER_KEYS = new Set(["full_name", "date_of_birth", "height_cm", "weight_kg"]);
const ANSWER_CODE = /^[a-z0-9_:]{1,40}$/i;

/**
 * The answer a screen took, as codes only, for the office's page report
 * (owner, 2026-11-23: which answers people chose): `screen` is the step, each
 * key its code ("female", "60_69"), a multi-choice joined with ",". Never the
 * name or the date of birth; anything that is not a short code is dropped.
 */
export function answerEventData(step: Step, patch: Record<string, unknown>): Record<string, string> {
  const kept = Object.entries(patch).flatMap(([key, value]): [string, string][] => {
    if (NOT_ANSWER_KEYS.has(key)) return [];
    const codes = (Array.isArray(value) ? value : [value]).filter((v): v is string => typeof v === "string" && ANSWER_CODE.test(v));
    return codes.length > 0 ? [[key, codes.join(",")]] : [];
  });
  return { screen: step, ...Object.fromEntries(kept) };
}

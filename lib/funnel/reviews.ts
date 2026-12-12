import { COPY } from "./copy";
import type { Answers } from "./types";

export type Review = { id: string; name: string; source: string; text: string };

/** What in the visitor's answers each review speaks to (owner, 2026-12-12). */
const FITS: Readonly<Record<string, (a: Answers) => number>> = {
  aviva: (a) => (a.training_goals?.includes("weight_loss") ? 2 : 0) + (a.training_barriers?.includes("no_time") ? 1 : 0),
  ilana: (a) =>
    (a.desired_feeling === "body_confidence" ? 2 : 0) +
    (a.training_goals?.includes("flexibility_balance") ? 1 : 0) +
    (a.daily_challenges?.some((c) => c !== "none") ? 1 : 0),
  orly: (a) => (a.desired_feeling === "daily_energy" || a.desired_feeling === "healthy_habit" ? 2 : 0) + 1,
  efraim: (a) => (a.desired_feeling === "sense_of_progress" || a.desired_feeling === "daily_energy" ? 2 : 0) + 1,
};

/**
 * The two reviews that fit this visitor best, in order; a man sees the men's reviews and a woman the
 * women's. Ties keep the list's own order, so the same answers always show the same reviews.
 */
export function reviewsFor(answers: Answers, count = 2): readonly Review[] {
  const list: readonly Review[] = answers.gender === "male" ? COPY.planBuilding.reviews.male : COPY.planBuilding.reviews.female;
  return list
    .map((r, i) => ({ r, i, score: FITS[r.id]?.(answers) ?? 0 }))
    .sort((x, y) => y.score - x.score || x.i - y.i)
    .slice(0, count)
    .map((x) => x.r);
}

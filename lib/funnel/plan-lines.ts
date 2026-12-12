import { COPY } from "./copy";
import type { Answers } from "./types";

const P = COPY.planBuilding;
const MAX_NAMED = 3;

type Line = { at: number; label: string };
type PlanAnswers = Pick<Answers, "pain_areas" | "daily_challenges" | "training_barriers">;

/** "א", "א וב", "א, ב וג": the Hebrew list, with ו joined to the last item. */
function joinHebrew(items: readonly string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} ו${items[items.length - 1]}`;
}

const firstLine = (picked: readonly string[] | undefined, lines: Readonly<Record<string, string>>, skip?: string) =>
  (picked ?? []).filter((v) => v !== skip).map((v) => lines[v]).find((l): l is string => Boolean(l));

/**
 * The loader's checklist, built from the visitor's own answers (owner, 2026-12-12):
 * the first line names what is hard day to day, the middle the areas that hurt, the last
 * what stopped them, answered with what the app gives. Any line with no answer behind it
 * keeps the owner's copy, so it is always three lines on one screen.
 */
export function planChecklist(answers: PlanAnswers | undefined): readonly Line[] {
  const named = (answers?.pain_areas ?? []).map((a) => P.painAreas[a]).filter((a): a is string => Boolean(a));
  const hurts = named.length > 0;
  const middle = hurts ? P.painLine.replace("{areas}", named.length > MAX_NAMED ? P.painMany : joinHebrew(named)) : undefined;
  // The pain barrier says the same as the pain line: then the next barrier speaks.
  const last = firstLine(answers?.training_barriers, P.barrierLines, hurts ? "pain" : undefined);
  const first = firstLine(answers?.daily_challenges, P.challengeLines);
  const labels = [first, middle, last];
  return P.checklist.map((l, i) => (labels[i] ? { ...l, label: labels[i] as string } : l));
}

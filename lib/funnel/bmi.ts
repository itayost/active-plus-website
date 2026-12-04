/**
 * The BMI on the height and weight screen (owner, 2026-12-04). The bands are the
 * WHO adult ones; the words never blame and promise nothing medical.
 */

export const HEIGHT = { min: 130, max: 210 } as const;
export const WEIGHT = { min: 35, max: 180 } as const;

/**
 * Where the rulers open, so most people barely move them (owner, 2026-12-04): a typical
 * Israeli of that gender aged 55 and over (women about 160 cm / 70 kg, men about 173 / 82),
 * a little shorter and lighter in the older age groups. A starting point, not data about
 * the person; with no gender the women's values (most visitors are women).
 */
export function startMetrics(gender: string | undefined, ageGroup: string | undefined): { height: number; weight: number } {
  const base = gender === "male" ? { height: 173, weight: 82 } : { height: 160, weight: 70 };
  const older = ageGroup === "70_79" ? 2 : ageGroup === "80_plus" ? 4 : ageGroup === "40_49" ? -1 : 0;
  return { height: base.height - older, weight: base.weight - older };
}

export type BmiBand = "under" | "normal" | "over" | "high";

/** kg / m², one decimal; null when either value is missing or out of range. */
export function bmiOf(heightCm: number | undefined, weightKg: number | undefined): number | null {
  if (!heightCm || !weightKg) return null;
  if (heightCm < HEIGHT.min || heightCm > HEIGHT.max || weightKg < WEIGHT.min || weightKg > WEIGHT.max) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export function bandOf(bmi: number): BmiBand {
  if (bmi < 18.5) return "under";
  if (bmi < 25) return "normal";
  if (bmi < 30) return "over";
  return "high";
}

/**
 * The words under the BMI (owner, 2026-12-04: the nearer the middle of the green, the warmer
 * the praise, "מצוין", "מעולה", "נהדר"). Inside 18.5-25 the verdict follows the distance from
 * its middle, 21.75; outside it the band's own gentle words.
 */
export type BmiVerdict = "excellent" | "great" | "good" | "fine" | Exclude<BmiBand, "normal">;

export const NORMAL_MIDDLE = 21.75;

export function verdictOf(bmi: number): BmiVerdict {
  const band = bandOf(bmi);
  if (band !== "normal") return band;
  const away = Math.abs(bmi - NORMAL_MIDDLE);
  if (away < 1) return "excellent";
  if (away < 1.75) return "great";
  if (away < 2.5) return "good";
  return "fine";
}

/** Where the marker sits on the scale, 0..1, over a 15-40 window. */
export function scalePosition(bmi: number): number {
  return Math.min(1, Math.max(0, (bmi - 15) / 25));
}

export const clampTo = (value: number, range: { min: number; max: number }): number =>
  Math.min(range.max, Math.max(range.min, Math.round(value)));

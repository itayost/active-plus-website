/**
 * The BMI on the height and weight screen (owner, 2026-12-04). The bands are the
 * WHO adult ones; the words never blame and promise nothing medical.
 */

export const HEIGHT = { min: 130, max: 210, female: 160, male: 172 } as const;
export const WEIGHT = { min: 35, max: 180, female: 68, male: 80 } as const;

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

/** Where the marker sits on the scale, 0..1, over a 15-40 window. */
export function scalePosition(bmi: number): number {
  return Math.min(1, Math.max(0, (bmi - 15) / 25));
}

export const clampTo = (value: number, range: { min: number; max: number }): number =>
  Math.min(range.max, Math.max(range.min, Math.round(value)));

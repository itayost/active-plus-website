/**
 * The goals question's version. From 2026-11-27 it was tested half and half:
 * "list" (cards with icons and a continue button) against "photo" (four photo
 * cards under "מה הכי חשוב לך עכשיו?", a tap moves on by itself). The list
 * took more visitors to the payment page, so every visitor now gets the list
 * and nothing is drawn (owner, 2026-12-01). The photo version stays in
 * components/funnel/steps.tsx in case it comes back.
 *
 * Every funnel event still carries `goals_variant`, now always "list", so the
 * dashboard's comparison keeps reading the same field.
 */

export type GoalsVariant = "list" | "photo";

/** The one version every visitor sees. */
export const GOALS_VARIANT: GoalsVariant = "list";

/** This browser's version, the same for the screen and its events. */
export function currentGoalsVariant(): GoalsVariant {
  return GOALS_VARIANT;
}

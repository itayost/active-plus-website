/**
 * The family invite code in peilimplus.co.il/f/<code> (owner, 2026-11-28; page 2026-12-01).
 * Same rule as the apps' FamilyCode: 10 characters from an alphabet without look-alikes
 * (no I, L, O, 0, 1), upper-cased, spaces and dashes dropped. Anything else is no code.
 */
export const FAMILY_CODE_LENGTH = 10;
const ALPHABET = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]+$/;

export function normalizeFamilyCode(raw: string | null | undefined): string | null {
  const cleaned = decodeURIComponent(raw ?? "").toUpperCase().replace(/[\s-]/g, "");
  return cleaned.length === FAMILY_CODE_LENGTH && ALPHABET.test(cleaned) ? cleaned : null;
}

/** The app's own link for the code: opens the app straight on the invite when it is installed. */
export function familyAppLink(code: string): string {
  return `activeplus://family/${code}`;
}

/** "ABCDE FGHJK": easier to read aloud and type. */
export function spacedFamilyCode(code: string): string {
  return `${code.slice(0, 5)} ${code.slice(5)}`;
}

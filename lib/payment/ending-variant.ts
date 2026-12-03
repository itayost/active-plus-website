/**
 * The ending test (owner, 2026-12-03): half of those who finish the questionnaire are offered the
 * 7-day gift, half the one workout, and each half is followed to a first payment. The half comes from
 * the questionnaire's own session id, so /my-plan, /payment and their events always agree, nothing new
 * is stored, and the dashboard can work it out again from the id.
 */
export type EndingVariant = "gift7" | "taster";

/**
 * Who gets which ending: "gift7" = the 7-day gift for everyone (owner, 2026-12-04), "split" = the half
 * and half test, "page" = the ending the page was given (one workout).
 */
export type EndingMode = "gift7" | "split" | "page";
export const ENDING_MODE: EndingMode = "gift7";

/** FNV-1a over the id: even and stable. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  // The low bit alone of FNV is weak on similar ids: fold the high half in.
  return (h ^ (h >>> 16)) >>> 0;
}

export function endingVariantFor(sessionId: string): EndingVariant {
  return hash(`ending1:${sessionId}`) % 2 === 0 ? "gift7" : "taster";
}

/**
 * Whether this visitor sees the one workout. `taster` is what the page was given; only that ending is
 * ever changed, never the plans or a local preview. With no session id (a link opened bare) the split
 * keeps the page's own.
 */
export function tasterFor(taster: boolean, sessionId: string | null, mode: EndingMode = ENDING_MODE): boolean {
  if (!taster || mode === "page") return taster;
  if (mode === "gift7") return false;
  return sessionId ? endingVariantFor(sessionId) === "taster" : taster;
}

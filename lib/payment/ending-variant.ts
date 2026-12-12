/**
 * The ending test (owner, 2026-12-03): half of those who finish the questionnaire are offered the
 * 7-day gift, half the one workout, and each half is followed to a first payment. The half comes from
 * the questionnaire's own session id, so /my-plan, /payment and their events always agree, nothing new
 * is stored, and the dashboard can work it out again from the id.
 */
export type EndingVariant = "gift7" | "taster";

/** Set to false to end the test: everyone gets the ending the page was given (one workout). */
export const ENDING_SPLIT = true;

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

/**
 * The wording test (owner, 2026-12-12: "אין בעיה שנעשה חצי וחצי"): of those offered the 7 days, half
 * read "7 ימים מתנה" and half "7 ימי ניסיון". Its own hash, so it is even inside each half of the
 * ending test, and the dashboard can work it out again from the session id.
 */
export type GiftWording = "gift" | "trial";

/** Set to false to end the wording test: everyone reads "מתנה". */
export const WORDING_SPLIT = true;

export function giftWordingFor(sessionId: string | null, split = WORDING_SPLIT): GiftWording {
  if (!split || !sessionId) return "gift";
  return hash(`wording1:${sessionId}`) % 2 === 0 ? "gift" : "trial";
}

export function endingVariantFor(sessionId: string): EndingVariant {
  return hash(`ending1:${sessionId}`) % 2 === 0 ? "gift7" : "taster";
}

/**
 * Whether this visitor sees the one workout. `taster` is what the page was given; the test only splits
 * that ending, never the plans or a local preview. No session id (a link opened bare): the page's own.
 */
export function tasterFor(taster: boolean, sessionId: string | null, split = ENDING_SPLIT): boolean {
  if (!taster || !split || !sessionId) return taster;
  return endingVariantFor(sessionId) === "taster";
}

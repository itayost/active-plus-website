"use client";

import { useEffect } from "react";
import { loadGtm } from "@/lib/analytics/gtm";

/**
 * Loads Google Tag Manager on every page. The cookie notice that used to gate it was removed
 * (owner, 2026-12-10: "שלא יהיה כפתור של עוגיות בכלל"); the privacy policy, section 9, says so.
 */
export default function TagManager({ gtmId }: { gtmId: string }) {
  useEffect(() => {
    loadGtm(gtmId);
  }, [gtmId]);
  return null;
}

import { platformOf } from "@/lib/store-link";

/**
 * The iPhone's way back from the App Store (owner, 2026-12-12). Apple passes nothing to a fresh install,
 * so an iPhone opens the app signed in only through the page's own "open the app" link. Once the visitor
 * has tapped download and comes back to this tab, the page offers that link at once.
 */
const KEY = "ap.app.download_tapped";

export function markDownloadTapped(): void {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // Private mode without storage: the prompt still shows on this visit through the in-memory listener.
  }
}

export function downloadWasTapped(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** True on an iPhone or iPad that reports itself (Android opens signed in through the Play referrer). */
export function needsOpenPrompt(userAgent: string | null | undefined): boolean {
  return platformOf(userAgent) === "ios";
}

"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { CANONICAL_HOST } from "@/lib/domains";
import { GENDER_FOR_PAYMENT } from "@/lib/funnel/storage";

/**
 * After paying, a one-time code that opens the app already signed in (owner, 2026-11-21): the
 * download link carries it to Google Play (Android reads it from the install referrer) and the
 * "פתיחת האפליקציה" button opens activeplus://signin?code=... on a phone that has the app.
 * The server (createAppSignin) spends this page's refresh token to prove who asks, so the page
 * then forgets its session without calling the server: a later refresh here would reuse a spent
 * token and end the app's session too. The code is kept in this tab for a reload.
 */
export const SIGNIN_CODE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const KEY = "ap.app.signin";

export type AppSignin = { code: string; expiresAt: number };

/** Pure: a stored value still in time, or null. */
export function parseAppSignin(raw: string | null, now = Date.now()): AppSignin | null {
  try {
    const v = JSON.parse(raw ?? "null") as Partial<AppSignin> | null;
    if (!v || typeof v.code !== "string" || !SIGNIN_CODE_PATTERN.test(v.code)) return null;
    if (typeof v.expiresAt !== "number" || v.expiresAt <= now) return null;
    return { code: v.code, expiresAt: v.expiresAt };
  } catch {
    return null;
  }
}

/**
 * The iPhone path (owner, 2026-12-13): the App Store carries no code to the app, so an iPhone
 * opened from the store starts the questionnaire again and never reaches its account (0 of 6 from
 * the site on Dec 12-13). Before the store it gets three steps instead: download, "משתמשים
 * רשומים? לחצו כאן", and the phone it just verified here. Pure for tests.
 */
export function isAppleMobile(userAgent: string, platform = "", touchPoints = 0): boolean {
  if (/iphone|ipad|ipod/i.test(userAgent)) return true;
  // iPadOS Safari reports a Mac; only a touch screen tells it apart.
  return platform === "MacIntel" && touchPoints > 1;
}

export function onAppleMobile(): boolean {
  try {
    return isAppleMobile(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
  } catch {
    return false;
  }
}

/** An Israeli phone as the trainee types it in the app: 972546263267 or +972... -> 054-626-3267. */
export function phoneForDisplay(phone: string | null | undefined): string | null {
  const digits = String(phone ?? "").replace(/\D/g, "");
  const local = digits.startsWith("972") ? `0${digits.slice(3)}` : digits;
  if (!/^05\d{8}$/.test(local)) return null;
  return `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`;
}

const PHONE_KEY = "ap.app.phone";

export function rememberAppPhone(phone: string | null | undefined): void {
  const shown = phoneForDisplay(phone);
  if (!shown) return;
  try {
    sessionStorage.setItem(PHONE_KEY, shown);
  } catch {
    // Blocked storage: the steps still show, without the number.
  }
}

export function storedAppPhone(): string | null {
  try {
    return phoneForDisplay(sessionStorage.getItem(PHONE_KEY));
  } catch {
    return null;
  }
}

export function storedAppSignin(): AppSignin | null {
  try {
    return parseAppSignin(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** The site's own Supabase auth cookies, removed in this browser only (no logout call). */
function forgetLocalSession(supabase: SupabaseClient): void {
  try {
    supabase.auth.stopAutoRefresh();
  } catch {
    // Older clients: the cookies below are what matters.
  }
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    if (name && name.startsWith("sb-") && name.includes("auth-token")) {
      document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    }
  }
}

/** Asks for the code once; null when it cannot (no session, server error). */
export async function createAppSignin(supabase: SupabaseClient): Promise<AppSignin | null> {
  const existing = storedAppSignin();
  if (existing) return existing;
  const session = (await supabase.auth.getSession()).data.session;
  if (!session?.refresh_token) return null;
  const { data, error } = await supabase.functions.invoke("createAppSignin", { body: { refresh_token: session.refresh_token } });
  const code = (data as { code?: unknown } | null)?.code;
  const expires = Date.parse(String((data as { expires_at?: unknown } | null)?.expires_at ?? ""));
  if (error || typeof code !== "string" || !SIGNIN_CODE_PATTERN.test(code) || !Number.isFinite(expires)) return null;
  // The server spent this page's refresh token: forget it here before anything refreshes it.
  forgetLocalSession(supabase);
  const signin = { code, expiresAt: expires };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(signin));
  } catch {
    // Blocked storage: the buttons still carry the code until the page closes.
  }
  return signin;
}

/**
 * The visitor's gender from the questionnaire, only to pick the app's opening photo (owner,
 * 2026-11-25): a woman sees the woman, a man the man. Null when unknown.
 */
function giftGender(): "female" | "male" | null {
  try {
    const value = sessionStorage.getItem(GENDER_FOR_PAYMENT);
    return value === "female" || value === "male" ? value : null;
  } catch {
    return null;
  }
}

/** The download link with the code for Google Play; the plain one link without it. */
export function downloadHref(code: string | null, gender: "female" | "male" | null = giftGender()): string {
  const params = new URLSearchParams({ utm_source: "website", utm_medium: "payment_success" });
  if (code) params.set("signin", code);
  if (gender) params.set("g", gender);
  return `/download?${params.toString()}`;
}

/**
 * What an iPhone copies as it leaves for the App Store (owner, 2026-12-13): the store hands the new
 * app nothing from the site, so the app reads this once on its first open and signs in with the code
 * (iOS asks the trainee once to allow the paste). Pasted anywhere else it is only the download page.
 */
export function clipboardSigninText(code: string, gender: "female" | "male" | null = giftGender()): string {
  return `https://${CANONICAL_HOST}${downloadHref(code, gender)}`;
}

/** Copies it inside the tap; a refused copy leaves the steps on screen as the way in. */
export async function copySigninForApp(code: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(clipboardSigninText(code));
    return true;
  } catch {
    return false;
  }
}

export function openAppHref(code: string, gender: "female" | "male" | null = giftGender()): string {
  return gender ? `activeplus://signin?code=${code}&g=${gender}` : `activeplus://signin?code=${code}`;
}

/** How long the app gets to take over before the store opens instead. */
const APP_OPEN_WAIT_MS = 1500;

/** Opens the app, signed in; a phone without it goes to the store. */
export function openAppOrStore(code: string): void {
  const timer = window.setTimeout(() => {
    document.removeEventListener("visibilitychange", onHidden);
    window.location.assign(downloadHref(code));
  }, APP_OPEN_WAIT_MS);
  function onHidden() {
    if (!document.hidden) return;
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onHidden);
  }
  document.addEventListener("visibilitychange", onHidden);
  window.location.assign(openAppHref(code));
}

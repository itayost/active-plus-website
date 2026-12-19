import { describe, expect, it } from "vitest";
import { clipboardSigninText, downloadHref, isAppleMobile, openAppHref, parseAppSignin, phoneForDisplay } from "@/lib/payment/app-signin";
import { storeUrlFor } from "@/lib/store-link";

const CODE = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJ_-12345";

describe("app sign-in after paying", () => {
  it("keeps a code still in time and drops anything else", () => {
    const now = 1_000_000;
    expect(parseAppSignin(JSON.stringify({ code: CODE, expiresAt: now + 1 }), now)).toEqual({ code: CODE, expiresAt: now + 1 });
    expect(parseAppSignin(JSON.stringify({ code: CODE, expiresAt: now }), now)).toBeNull();
    expect(parseAppSignin(JSON.stringify({ code: "short", expiresAt: now + 1 }), now)).toBeNull();
    expect(parseAppSignin("nope", now)).toBeNull();
  });

  it("puts the code on the download link and in the app link", () => {
    expect(downloadHref(CODE)).toBe(`/download?utm_source=website&utm_medium=payment_success&signin=${CODE}`);
    expect(downloadHref(null)).toBe("/download?utm_source=website&utm_medium=payment_success");
    expect(openAppHref(CODE)).toBe(`activeplus://signin?code=${CODE}`);
  });

  it("carries a valid code to Google Play's referrer, never to the App Store", () => {
    const params = new URLSearchParams(`utm_source=website&signin=${CODE}`);
    expect(decodeURIComponent(storeUrlFor("android", params).split("referrer=")[1])).toBe(`utm_source=website&signin=${CODE}`);
    expect(storeUrlFor("ios", params)).not.toContain(CODE);
    expect(storeUrlFor("android", new URLSearchParams("signin=bad"))).not.toContain("signin");
  });

  it("carries the questionnaire's gender for the app's opening photo, and nothing else", () => {
    expect(downloadHref(CODE, "female")).toBe(`/download?utm_source=website&utm_medium=payment_success&signin=${CODE}&g=female`);
    expect(openAppHref(CODE, "male")).toBe(`activeplus://signin?code=${CODE}&g=male`);
    expect(openAppHref(CODE, null)).toBe(`activeplus://signin?code=${CODE}`);
    const params = new URLSearchParams(`signin=${CODE}&g=female`);
    expect(decodeURIComponent(storeUrlFor("android", params).split("referrer=")[1])).toBe(`signin=${CODE}&g=female`);
    expect(storeUrlFor("android", new URLSearchParams("g=other"))).not.toContain("g%3D");
  });
});

describe("the iPhone steps", () => {
  it("knows an iPhone, an iPad and an iPad that says Mac", () => {
    expect(isAppleMobile("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)")).toBe(true);
    expect(isAppleMobile("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)")).toBe(true);
    expect(isAppleMobile("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5)).toBe(true);
  });

  it("leaves out Android and a real Mac", () => {
    expect(isAppleMobile("Mozilla/5.0 (Linux; Android 14; SM-A566B)")).toBe(false);
    expect(isAppleMobile("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 0)).toBe(false);
  });

  it("shows the phone as the trainee types it in the app", () => {
    expect(phoneForDisplay("972546263267")).toBe("054-626-3267");
    expect(phoneForDisplay("+972546263267")).toBe("054-626-3267");
    expect(phoneForDisplay("0546263267")).toBe("054-626-3267");
  });

  it("shows no number it cannot read", () => {
    expect(phoneForDisplay(null)).toBeNull();
    expect(phoneForDisplay("")).toBeNull();
    expect(phoneForDisplay("97231234567")).toBeNull();
  });
});

describe("clipboardSigninText", () => {
  it("is the full download link the iPhone app reads on its first open", () => {
    expect(clipboardSigninText(CODE, null)).toBe(`https://peilimplus.co.il/download?utm_source=website&utm_medium=payment_success&signin=${CODE}`);
    expect(clipboardSigninText(CODE, "male")).toBe(`https://peilimplus.co.il/download?utm_source=website&utm_medium=payment_success&signin=${CODE}&g=male`);
  });
});

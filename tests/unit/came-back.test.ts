import { describe, expect, it } from "vitest";
import { needsOpenPrompt } from "@/lib/payment/came-back";
import { CHECKOUT_COPY } from "@/lib/payment/copy";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const SAMSUNG = "Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const FACEBOOK_IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/470.0]";

describe("the iPhone's open-app card after the App Store", () => {
  it("shows on an iPhone, in Safari or inside Facebook", () => {
    expect(needsOpenPrompt(IPHONE)).toBe(true);
    expect(needsOpenPrompt(FACEBOOK_IPHONE)).toBe(true);
  });

  it("never shows on Android, which opens signed in through the Play referrer, or a computer", () => {
    expect(needsOpenPrompt(SAMSUNG)).toBe(false);
    expect(needsOpenPrompt("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe(false);
    expect(needsOpenPrompt(null)).toBe(false);
  });

  it("keeps the second button short enough for one line on a phone", () => {
    expect(CHECKOUT_COPY.success.openInstalled.length).toBeLessThanOrEqual(20);
  });
});

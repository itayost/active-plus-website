import { describe, expect, it, vi } from "vitest";
import { openAppOrStore } from "@/lib/payment/app-signin";
import { COPY } from "@/lib/funnel/copy";
import { endingOf, TASTER_COPY } from "@/lib/payment/gift";

describe("endingOf", () => {
  it("gives the 7 days while the office's switch is on (2026-12-13), the plans while it is off", () => {
    expect(endingOf(true)).toEqual({ gift: true, taster: false });
    expect(endingOf(false)).toEqual({ gift: false, taster: false });
  });
  it("lets a local preview pick either ending", () => {
    expect(endingOf(false, "taster-claimed")).toEqual({ gift: true, taster: true });
    expect(endingOf(true, "offer")).toEqual({ gift: true, taster: false });
  });
});

describe("the third line", () => {
  it("has a benefit for every goal of the questionnaire", () => {
    // cognition: no longer offered (owner, 2026-12-12), kept for older answers.
    const goals = [...COPY.goals.options.map((o) => o.value), "cognition"].sort();
    expect(Object.keys(TASTER_COPY.goalBenefit).sort()).toEqual(goals);
  });
});

describe("openAppOrStore", () => {
  const run = (hides: boolean) => {
    vi.useFakeTimers();
    const went: string[] = [];
    let hidden: (() => void) | undefined;
    vi.stubGlobal("document", { hidden: hides, addEventListener: (_: string, f: () => void) => (hidden = f), removeEventListener: () => {} });
    vi.stubGlobal("window", { setTimeout, clearTimeout, location: { assign: (u: string) => went.push(u) } });
    openAppOrStore("c".repeat(43));
    if (hides) hidden?.();
    vi.advanceTimersByTime(2000);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    return went;
  };
  it("opens the app and stops there when the app takes over", () => {
    expect(run(true)).toEqual([expect.stringMatching(/^activeplus:\/\/signin/)]);
  });
  it("goes to the store when nothing opened", () => {
    expect(run(false)).toEqual([expect.stringMatching(/^activeplus:/), expect.stringMatching(/^\/download/)]);
  });
});

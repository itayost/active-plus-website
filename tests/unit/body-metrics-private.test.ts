import { describe, expect, it } from "vitest";
import { answerEventData, FUNNEL_EVENT_NAMES, VIEW_EVENT } from "@/lib/funnel/events";
import { buildMergePayload } from "@/lib/funnel/payload";

describe("height and weight stay in the browser (owner, 2026-12-04)", () => {
  it("are never in the payload the server merges", () => {
    const payload = buildMergePayload({ gender: "female", height_cm: 160, weight_kg: 70 });
    expect(payload).toEqual({ gender: "female" });
  });
  it("are never in the answer event, only the screen's name", () => {
    expect(answerEventData("bodyMetrics", { height_cm: 160, weight_kg: 70 })).toEqual({ screen: "bodyMetrics" });
  });
  it("the screen itself is counted as a view", () => {
    expect(VIEW_EVENT.bodyMetrics).toBe("body_metrics_view");
    expect(FUNNEL_EVENT_NAMES.has("body_metrics_view")).toBe(true);
  });
});

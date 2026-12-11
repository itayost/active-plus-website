import { describe, expect, it } from "vitest";
import { CAMPAIGN_GENDER, CAMPAIGN_GENDER_REDIRECTS } from "@/lib/funnel/ad-campaign-gender";
import { PROTECTED_PATHS } from "@/lib/redirects";

describe("single-gender ad campaigns", () => {
  it("sends the women's campaign to the women's questionnaire from the home page and the questionnaire", () => {
    const women = CAMPAIGN_GENDER_REDIRECTS.filter((r) => r.has[0].value === "120249006311250678");
    expect(women.map((r) => r.source).sort()).toEqual(["/", "/questionnaire"]);
    expect(new Set(women.map((r) => r.destination))).toEqual(new Set(["/questionnaire/women"]));
  });

  it("sends the men's campaign to the men's questionnaire", () => {
    const men = CAMPAIGN_GENDER_REDIRECTS.filter((r) => r.has[0].value === "120249006450440678");
    expect(new Set(men.map((r) => r.destination))).toEqual(new Set(["/questionnaire/men"]));
  });

  it("leaves the mixed campaign on the gender question", () => {
    expect(CAMPAIGN_GENDER["120249046884860678"]).toBeUndefined();
  });

  it("is temporary, matches utm_campaign only, and never touches a store-registered path", () => {
    for (const r of CAMPAIGN_GENDER_REDIRECTS) {
      expect(r.permanent).toBe(false);
      expect(r.has).toEqual([{ type: "query", key: "utm_campaign", value: expect.stringMatching(/^\d+$/) }]);
      expect(PROTECTED_PATHS as readonly string[]).not.toContain(r.source);
      expect(r.destination).not.toBe(r.source);
    }
  });
});

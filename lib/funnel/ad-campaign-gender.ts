import type { EntryGender } from "./entry-gender";

/**
 * Which Meta campaigns are a single gender (owner, 2026-12-11): a click on the women's ad goes straight
 * to the age question with "woman" answered, without depending on the link typed into the ad.
 * Measured 2026-11-27 to 2026-12-11 by the gender the visitors chose:
 *   120249006311250678 (women's ad): 208 women, 3 men
 *   120249006450440678 (men's ad):   177 men, 2 women
 * The third running campaign (120249046884860678) brings both (52 women, 33 men) and keeps the gender
 * question. A new campaign is not listed until it is added here, so it keeps the gender question too.
 */
export const CAMPAIGN_GENDER: Readonly<Record<string, EntryGender>> = {
  "120249006311250678": "female",
  "120249006450440678": "male",
};

/** The pages an ad may land on that open on the gender question. */
const SOURCES = ["/", "/questionnaire"] as const;

const PATH: Record<EntryGender, string> = { female: "/questionnaire/women", male: "/questionnaire/men" };

/**
 * Temporary (307) redirects for next.config: Next keeps the query string, so the ad's utm labels
 * reach the questionnaire and are remembered there (lib/analytics/ad-source).
 */
export const CAMPAIGN_GENDER_REDIRECTS = Object.entries(CAMPAIGN_GENDER).flatMap(([campaign, gender]) =>
  SOURCES.map((source) => ({
    source,
    has: [{ type: "query" as const, key: "utm_campaign", value: campaign }],
    destination: PATH[gender],
    permanent: false,
  })),
);

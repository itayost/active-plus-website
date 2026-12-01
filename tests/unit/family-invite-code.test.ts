import { describe, expect, it } from "vitest";
import { familyAppLink, normalizeFamilyCode, spacedFamilyCode } from "@/lib/family/invite-code";

describe("family invite code", () => {
  it("accepts the apps' codes, in any case, with spaces or dashes", () => {
    expect(normalizeFamilyCode("abcdefgh23")).toBe("ABCDEFGH23");
    expect(normalizeFamilyCode("ABCDE-FGH23")).toBe("ABCDEFGH23");
    expect(normalizeFamilyCode("ABCDE%20FGH23")).toBe("ABCDEFGH23");
  });

  it("refuses look-alike letters, other lengths and nothing", () => {
    expect(normalizeFamilyCode("ABCDEFGHI2")).toBeNull();
    expect(normalizeFamilyCode("ABCDEFGH20")).toBeNull();
    expect(normalizeFamilyCode("ABCDEFGH2")).toBeNull();
    expect(normalizeFamilyCode(undefined)).toBeNull();
  });

  it("builds the app link and the spaced code", () => {
    expect(familyAppLink("ABCDEFGH23")).toBe("activeplus://family/ABCDEFGH23");
    expect(spacedFamilyCode("ABCDEFGH23")).toBe("ABCDE FGH23");
  });
});

// @featuretrace:tutor-promotion — Promotion wizard words: outcomes and the family note.
// Layer: test
// Related: lib/promotion-wizard.ts
import { familyMessage, outcomeLabel, PROMOTION_STEPS } from "@/lib/promotion-wizard";

describe("promotion wizard", () => {
  it("has the three steps from the page plan", () => {
    expect(PROMOTION_STEPS).toEqual(["Evidence", "Decision", "Notify family"]);
  });

  it("says outcomes as people do", () => {
    expect(outcomeLabel("PROMOTED")).toBe("Promoted");
    expect(outcomeLabel("FAILED")).toBe("Not ready yet");
    expect(outcomeLabel("SOMETHING_NEW")).toBe("Something new");
  });

  it("writes a plain family note for each outcome", () => {
    expect(familyMessage({ firstName: "Ava", subject: "MATHEMATICS", outcome: "PROMOTED", percentage: 86.4, toLevel: "9.4" })).toBe(
      "Ava passed the Maths promotion test (86%) and has moved up to level 9.4. Well done on the steady work.",
    );
    expect(familyMessage({ firstName: "Ava", subject: "ENGLISH", outcome: "BORDERLINE", percentage: 68 })).toContain("was close (68%)");
    expect(familyMessage({ firstName: "Ava", subject: "ENGLISH", outcome: "FAILED", percentage: 40 })).toContain("not quite ready");
    expect(familyMessage({ firstName: "Ava", subject: "ENGLISH", outcome: "PENDING", percentage: 0 })).toContain("once it's marked");
  });
});

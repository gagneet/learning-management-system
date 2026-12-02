// @featuretrace:student-awards — Shaping for "My awards": badge grid without streaks, prize states, certificates, redemption labels.
// Layer: test
// Related: lib/student-awards.ts
//          components/student-awards/AwardsView.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MASTERY_RULES, badgeTiles, certificates, prizeState, redemptionLabel } from "@/lib/student-awards";
import AwardsView, { type AwardsViewData } from "@/components/student-awards/AwardsView";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

describe("badgeTiles", () => {
  const def = (id: string, category: "COMPLETION" | "STREAK" | "MASTERY" | "SOCIAL" | "SPECIAL", isActive = true) => ({ id, name: id, description: `do ${id}`, category, isActive });
  it("earned first, then locked with their criteria; streak badges and inactive ones are never shown", () => {
    const tiles = badgeTiles(
      [def("a", "COMPLETION"), def("streak", "STREAK"), def("b", "MASTERY"), def("old", "SPECIAL", false), def("c", "SOCIAL")],
      [{ badgeId: "b", awardedAt: new Date("2026-11-01") }, { badgeId: "streak", awardedAt: new Date("2026-11-01") }],
    );
    expect(tiles.map((t) => [t.id, t.earned])).toEqual([["b", true], ["a", false], ["c", false]]);
    expect(tiles[1].criteria).toBe("do a");
  });
});

describe("prizeState", () => {
  it("Choose when affordable, Need N when not, Waiting for desk while a redemption is pending", () => {
    expect(prizeState({ id: "p", cost: 200 }, 640, new Set())).toEqual({ kind: "choose" });
    expect(prizeState({ id: "p", cost: 700 }, 640, new Set())).toEqual({ kind: "need", short: 60 });
    expect(prizeState({ id: "p", cost: 200 }, 640, new Set(["p"]))).toEqual({ kind: "pending" });
  });
});

describe("redemptionLabel", () => {
  it("names each status for a child", () => {
    expect(redemptionLabel("PENDING")).toBe("Waiting for desk");
    expect(redemptionLabel("FULFILLED")).toBe("Collected");
    expect(redemptionLabel("REJECTED")).toBe("Not approved");
  });
});

describe("certificates", () => {
  it("one per promotion, plus the next one still to earn per subject", () => {
    const c = certificates(
      [{ id: "h1", subject: "MATHEMATICS", changeType: "PROMOTED", toAge: { australianYear: "Year 5" } }, { id: "h2", subject: "ENGLISH", changeType: "INITIAL_PLACEMENT", toAge: { australianYear: "Year 3" } }],
      [{ placementId: "p", subjectName: "Maths", done: 20, total: 25, promotionNext: false }],
    );
    expect(c.earned).toEqual([{ id: "h1", title: "Maths Year 5" }]);
    expect(c.next).toEqual([{ id: "p", title: "Maths · next level", detail: "5 lessons to go" }]);
  });
});

describe("AwardsView", () => {
  const data = (over: Partial<AwardsViewData> = {}): AwardsViewData => ({
    levels: [{ placementId: "p", subject: "MATHEMATICS", subjectName: "Maths", yearLabel: "Year 5", done: 3, total: 25, promotionNext: false, nextText: "22 lessons, then the promotion test", vs: null }],
    points: 640,
    badges: [
      { id: "b1", name: "First Steps", criteria: "Complete your first lesson", earned: true, category: "COMPLETION" },
      { id: "b2", name: "Quiz Master", criteria: "Get 100% on 10 quizzes", earned: false, category: "MASTERY" },
    ],
    certificates: { earned: [{ id: "h1", title: "Maths Year 5" }], next: [] },
    stars: [],
    prizeShop: true,
    balance: 640,
    prizes: [
      { id: "a1", name: "Pencil set", cost: 200, imageUrl: null, state: { kind: "choose" } },
      { id: "a2", name: "Book voucher", cost: 600, imageUrl: null, state: { kind: "pending" } },
      { id: "a3", name: "Big prize", cost: 700, imageUrl: null, state: { kind: "need", short: 60 } },
    ],
    ...over,
  });
  const html = renderToStaticMarkup(h(AwardsView, { data: data() }));
  const t = text(html);
  it("one h1 and the mastery copy", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(t).toContain("You earn points by mastering lessons and reaching goals, not by doing more questions.");
  });
  it("mastery points card lists the earning rules and shows no XP level", () => {
    for (const r of MASTERY_RULES) expect(t).toContain(`+${r.points} · ${r.label}`);
    expect(t).toContain("640");
    expect(t).not.toMatch(/\bXP\b|Level \d|Leaderboard|Streak/i);
  });
  it("badges: earned gold disc, locked grey with criteria, count", () => {
    expect(t).toContain("1 of 2 earned");
    expect(html).toContain("bg-[#FFF1C9]");
    expect(t).toContain("Get 100% on 10 quizzes");
  });
  it("prize shelf: Choose / Waiting for desk / Need N", () => {
    expect(t).toContain("Choose");
    expect(t).toContain("Waiting for desk");
    expect(t).toContain("Need 60");
  });
  it("no tutor stars → the Stars section says how to earn one; shop off → no prize shelf", () => {
    const off = text(renderToStaticMarkup(h(AwardsView, { data: data({ prizeShop: false }) })));
    expect(off).toContain("Stars from tutors");
    expect(off).toContain("No stars yet");
    expect(off).not.toContain("Prize shelf");
  });
  it("tutor stars when there are some", () => {
    const on = text(renderToStaticMarkup(h(AwardsView, { data: data({ stars: [{ id: "x", text: "Kept going on fractions", when: "Tuesday" }] }) })));
    expect(on).toContain("Stars from tutors");
    expect(on).toContain("Kept going on fractions");
  });
});

// @featuretrace:demo-seed — OPS-14: the seed refuses to wipe a database that holds a real (unmarked) centre.
// Layer: test
// Data flow: fixtures → prisma/seed-guard.ts → refusal or null (global)
// Related: prisma/seed-guard.ts, prisma/seed.ts, scripts/seed-check.ts
import { DEMO_CENTRE_SLUGS, isDemoCentre, markDemo, seedGuard, unmarkedCentres } from "@/prisma/seed-guard";

const real = { name: "Bright Minds Parramatta", slug: "bright-minds", settings: { timezone: "Australia/Sydney" } };
const marked = { name: "Main Campus", slug: "main-campus", settings: { demo: true } };

describe("seedGuard", () => {
  it("negative: refuses when one unmarked centre exists, and names it", () => {
    const why = seedGuard([marked, real], {});
    expect(why).toMatch(/Bright Minds Parramatta/);
    expect(why).toMatch(/SEED_ALLOW_REAL_DATA=1/);
  });

  it("negative: only the exact value 1 overrides", () => {
    expect(seedGuard([real], { SEED_ALLOW_REAL_DATA: "true" })).not.toBeNull();
    expect(seedGuard([real], { SEED_ALLOW_REAL_DATA: "0" })).not.toBeNull();
  });

  it("positive: runs on an empty database and on a demo-only one", () => {
    expect(seedGuard([], {})).toBeNull();
    expect(seedGuard([marked, { name: "Online Campus", slug: "online-campus", settings: { demo: true, language: "en" } }], {})).toBeNull();
  });

  it("positive: SEED_ALLOW_REAL_DATA=1 overrides", () => {
    expect(seedGuard([real], { SEED_ALLOW_REAL_DATA: "1" })).toBeNull();
  });

  it("edge: the seed's own centres from before the mark (legacy, no demo key) count as demo", () => {
    for (const slug of DEMO_CENTRE_SLUGS) expect(isDemoCentre({ slug, settings: { language: "en" } })).toBe(true);
    expect(isDemoCentre({ slug: "main-campus", settings: null })).toBe(true);
    expect(seedGuard([{ name: "Main Campus", slug: "main-campus", settings: { timezone: "Australia/Sydney" } }], {})).toBeNull();
  });

  it("edge: a seed slug explicitly marked demo: false is real; odd settings shapes are not demo", () => {
    expect(isDemoCentre({ slug: "main-campus", settings: { demo: false } })).toBe(false);
    expect(isDemoCentre({ slug: "x", settings: [true] })).toBe(false);
    expect(isDemoCentre({ slug: "x", settings: { demo: "true" } })).toBe(false);
    expect(unmarkedCentres([marked, real]).map((c) => c.slug)).toEqual(["bright-minds"]);
  });
});

describe("markDemo", () => {
  it("keeps existing settings and adds the mark", () => {
    expect(markDemo({ supervisorCanSeeMoney: true })).toEqual({ supervisorCanSeeMoney: true, demo: true });
    expect(markDemo(null)).toEqual({ demo: true });
    expect(markDemo([1])).toEqual({ demo: true });
  });
});

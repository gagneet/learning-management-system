// @featuretrace:demo-seed — OPS-3: the Playwright guard refuses a database with a real (unmarked) centre.
// Layer: test
// Data flow: fixtures → tests/helpers/demo-guard.ts → refusal or null (global)
// Related: prisma/seed-guard.ts, playwright.config.ts
import { e2eRefusal } from "../helpers/demo-guard";

const real = { name: "Bright Minds Parramatta", slug: "bright-minds", settings: { timezone: "Australia/Sydney" } };
const marked = { name: "Main Campus", slug: "main-campus", settings: { demo: true } };

describe("e2eRefusal", () => {
  it("negative: one unmarked centre stops the run, and is named", () => {
    expect(e2eRefusal([marked, real])).toMatch(/Bright Minds Parramatta/);
  });

  it("negative: SEED_ALLOW_REAL_DATA does not override it", () => {
    process.env.SEED_ALLOW_REAL_DATA = "1";
    try {
      expect(e2eRefusal([real])).not.toBeNull();
    } finally {
      delete process.env.SEED_ALLOW_REAL_DATA;
    }
  });

  it("edge: demo: \"true\" (a string) is not the mark", () => {
    expect(e2eRefusal([{ ...marked, settings: { demo: "true" } }])).not.toBeNull();
  });

  it("positive: a demo-only database runs", () => {
    expect(e2eRefusal([marked, { name: "Online Campus", slug: "online-campus", settings: { demo: true } }])).toBeNull();
  });
});

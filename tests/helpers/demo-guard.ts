// @featuretrace:demo-seed — OPS-3: Playwright refuses to run against a database that holds a real (unmarked) centre.
// Layer: test
// Data flow: center.findMany (slug, name, settings) → e2eRefusal → throw before any spec runs (global: every centre)
// Related: prisma/seed-guard.ts, playwright.config.ts, scripts/seed-check.ts
// Tests: tests/api/e2e-guard.test.ts
//
// E2E specs log in as demo users and change data, so they only run on a demo-only database. Unlike the seed,
// SEED_ALLOW_REAL_DATA does not override this guard.
import { seedGuard, type CentreForGuard } from "../../prisma/seed-guard";

/** Why the E2E suite must not run, or null. */
export function e2eRefusal(centres: CentreForGuard[]): string | null {
  const why = seedGuard(centres, {});
  return why && `Playwright stopped: ${why.split(". ")[0]}. E2E runs only on a demo-only database.`;
}

/** Playwright globalSetup. */
export default async function globalSetup(): Promise<void> {
  const { prisma } = await import("../../lib/prisma");
  try {
    const why = e2eRefusal(await prisma.center.findMany({ select: { name: true, slug: true, settings: true } }));
    if (why) throw new Error(why);
  } finally {
    await prisma.$disconnect();
  }
}

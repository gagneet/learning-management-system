// @featuretrace:demo-seed — OPS-14: the seed deletes every row of ~50 tables, so it refuses when a real centre exists.
// Layer: seed
// Data flow: center.findMany (slug, name, settings) → seedGuard → stop before any delete, or run (global: every centre)
// Related: prisma/seed.ts, scripts/seed-check.ts
// Tests: tests/api/seed-guard.test.ts
//
// Pure: no database here. A demo centre carries `Center.settings.demo: true`, written by the seed.
import type { Prisma } from '@prisma/client';

/**
 * The slugs `prisma/seed.ts` upserts. Centres the seed made before the mark existed (production up to 2.5.0) have no
 * `demo` key; one of these slugs with no `demo` key still counts as demo, so the next per-release re-seed runs and
 * writes the mark. A centre with `demo: false` is real whatever its slug.
 */
export const DEMO_CENTRE_SLUGS: readonly string[] = ['main-campus', 'online-campus'];

export interface CentreForGuard {
  name?: string;
  slug: string;
  settings: Prisma.JsonValue | null;
}

function asObject(settings: Prisma.JsonValue | null): Prisma.JsonObject {
  return settings !== null && typeof settings === 'object' && !Array.isArray(settings) ? settings : {};
}

export function isDemoCentre(c: CentreForGuard): boolean {
  const s = asObject(c.settings);
  if ('demo' in s) return s.demo === true;
  return DEMO_CENTRE_SLUGS.includes(c.slug);
}

export function unmarkedCentres<T extends CentreForGuard>(centres: T[]): T[] {
  return centres.filter((c) => !isDemoCentre(c));
}

/** Why the seed must not run, or null. Only `SEED_ALLOW_REAL_DATA=1` overrides (a throwaway copy only). */
export function seedGuard(centres: CentreForGuard[], env: Record<string, string | undefined>): string | null {
  const real = unmarkedCentres(centres);
  if (real.length === 0 || env.SEED_ALLOW_REAL_DATA === '1') return null;
  const names = real.map((c) => `"${c.name ?? c.slug}" (${c.slug})`).join(', ');
  return (
    `This database holds ${real.length} centre(s) that are not demo centres: ${names}. ` +
    'The seed deletes every row before writing the demo, so it stopped before deleting anything. ' +
    'Seed an empty or demo-only database, or set SEED_ALLOW_REAL_DATA=1 on a throwaway copy.'
  );
}

/** The centre's settings with the demo mark added; other keys are kept. */
export function markDemo(settings: Prisma.JsonValue | null): Prisma.JsonObject {
  return { ...asObject(settings), demo: true };
}

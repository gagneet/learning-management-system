// @featuretrace:gamification — Route rule: one XP write path (badges and points are never hand-awarded; AUD-simplify-2 removed award-badge/award-xp).
// Layer: test
// Related: lib/gamification-utils.ts
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

describe("single XP write path", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = path.join(dir, n);
      return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) ? [p] : [];
    });

  it("no route or page writes the XP ledger or XP totals directly", () => {
    const offenders = [...files("app"), ...files("lib")]
      .filter((f) => f !== path.join("lib", "gamification-utils.ts"))
      .filter((f) => {
        const src = readFileSync(f, "utf8");
        return /xPTransaction\.(create|createMany|update|upsert)\b/.test(src) || /(xp|totalXP):\s*\{\s*(increment|decrement)/.test(src);
      });
    expect(offenders).toEqual([]);
  });
});

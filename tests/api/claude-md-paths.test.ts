// AUD-simplify-10: every repo path CLAUDE.md names in backticks must exist, so the project map can't drift.
// Layer: test
// Data flow: CLAUDE.md → backticked tokens that start with a top-level repo folder → existsSync (global)
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TOP = /^(app|lib|components|contexts|prisma|scripts|docs|tests|tasks|deploy|types|config|design_handoff_aetherlearn)\//;

/** Backticked repo paths in a markdown text; globs (`*`) and import specifiers without an extension are skipped. */
function namedPaths(markdown: string): string[] {
  const tokens = [...markdown.matchAll(/`([^`\s]+)`/g)].map((m) => m[1].replace(/[:,;)]+$/, ""));
  return [...new Set(tokens.filter((t) => TOP.test(t) && !t.includes("*") && (/\.[a-z]+$/.test(t) || t.endsWith("/"))))];
}

describe("CLAUDE.md paths", () => {
  it("skips globs and import specifiers", () => {
    expect(namedPaths("`lib/a.ts` `lib/marking/*` `@/lib/prisma` `docs/x/` `lib/b.ts`:")).toEqual(["lib/a.ts", "docs/x/", "lib/b.ts"]);
  });

  it("names only paths that exist", () => {
    const paths = namedPaths(readFileSync(path.join(ROOT, "CLAUDE.md"), "utf8"));
    expect(paths.length).toBeGreaterThan(50);
    expect(paths.filter((p) => !existsSync(path.join(ROOT, p)))).toEqual([]);
  });
});

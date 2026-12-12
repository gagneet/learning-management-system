// @featuretrace:wcag-audit — AUD-wcag-5 (WCAG 2.4.1): the root layout's "Skip to content" link points at #main-content, so every signed-in page
// must render exactly that target, on a <main> landmark.
// Layer: test
// Data flow: tests → app/layout.tsx (skip link) · every page under app/dashboard and app/admin (global)
// Related: app/layout.tsx
//          components/templates/PageBody.tsx
//          app/dashboard/assessor/AssessorQueue.tsx
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const ROOT = resolve(__dirname, "../..");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith(".tsx")) out.push(p);
  }
  return out;
}

const TARGET = /<main\b[^>]*\bid="main-content"/;

/** Resolve an import specifier to a .tsx/.ts file in the repo, or null (packages, CSS). */
function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = resolve(dirname(from), spec);
  else return null;
  for (const c of [base, `${base}.tsx`, `${base}.ts`, join(base, "index.tsx"), join(base, "index.ts")]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

/** True when the page, or anything it imports (transitively), renders <main id="main-content">. */
function reachesTarget(page: string): boolean {
  const seen = new Set<string>();
  const stack = [page];
  while (stack.length) {
    const file = stack.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    if (TARGET.test(src)) return true;
    for (const m of src.matchAll(/from\s+["']([^"']+)["']/g)) {
      const next = resolveImport(file, m[1]);
      if (next) stack.push(next);
    }
  }
  return false;
}

/** A page that never renders: it only redirects (no JSX at all). */
function onlyRedirects(src: string): boolean {
  return /\bredirect\(/.test(src) && !/<[A-Za-z]/.test(src);
}

describe("skip link target (AUD-wcag-5)", () => {
  it("the root layout's skip link points at #main-content", () => {
    expect(readFileSync(join(ROOT, "app/layout.tsx"), "utf8")).toContain('href="#main-content"');
  });

  it("every <main> under app/ and components/ is the skip target", () => {
    const bad = [...walk(join(ROOT, "app")), ...walk(join(ROOT, "components"))].flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/<main\b[^>]*>/g)]
        .filter((m) => !/\bid="main-content"/.test(m[0]))
        .map(() => relative(ROOT, f)),
    );
    expect(bad).toEqual([]);
  });

  it("every dashboard and admin page renders <main id=\"main-content\">", () => {
    const pages = [...walk(join(ROOT, "app/dashboard")), ...walk(join(ROOT, "app/admin"))].filter((f) =>
      f.endsWith("/page.tsx"),
    );
    expect(pages.length).toBeGreaterThan(50);
    const missing = pages
      .filter((p) => !onlyRedirects(readFileSync(p, "utf8")) && !reachesTarget(p))
      .map((p) => relative(ROOT, p));
    expect(missing).toEqual([]);
  });
});

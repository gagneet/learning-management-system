// @featuretrace:client-boundary — No client component may import server-only code (Prisma, auth, next/headers), even indirectly.
// Layer: test
// Data flow: every "use client" file → follow local imports (@/…, ./…) → fail if lib/prisma.ts, lib/auth.ts or next/headers is reached
// Why: a client import of lib/prisma pulls the pg driver into the browser bundle and the dev server fails every page.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FORBIDDEN_FILES = [path.join(ROOT, "lib/prisma.ts"), path.join(ROOT, "lib/auth.ts")];
const FORBIDDEN_MODULES = ["next/headers", "server-only", "@prisma/adapter-pg", "pg"];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

function resolve(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? path.join(ROOT, spec.slice(2)) : spec.startsWith(".") ? path.resolve(path.dirname(from), spec) : null;
  if (!base) return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

/** Value imports only: `import type` and `export type` are erased and safe. */
function imports(file: string): string[] {
  const src = readFileSync(file, "utf8");
  const out: string[] = [];
  for (const m of src.matchAll(/^\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/gms)) out.push(m[1]);
  for (const m of src.matchAll(/^\s*import\s+["']([^"']+)["']/gm)) out.push(m[1]);
  return out;
}

function chainToServer(start: string): string[] | null {
  const seen = new Set<string>();
  const stack: { file: string; chain: string[] }[] = [{ file: start, chain: [start] }];
  while (stack.length) {
    const { file, chain } = stack.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const spec of imports(file)) {
      if (FORBIDDEN_MODULES.includes(spec)) return [...chain, spec];
      const next = resolve(file, spec);
      if (!next) continue;
      if (FORBIDDEN_FILES.includes(next)) return [...chain, next];
      // Server files (route handlers, server actions) are not followed into the client bundle.
      if (/^\s*["']use server["']/m.test(readFileSync(next, "utf8"))) continue;
      stack.push({ file: next, chain: [...chain, next] });
    }
  }
  return null;
}

const clientFiles = ["app", "components", "contexts", "lib"]
  .flatMap((d) => walk(path.join(ROOT, d)))
  .filter((f) => /^\s*["']use client["']/.test(readFileSync(f, "utf8")));

describe("client components never reach server-only code", () => {
  it("finds the client components to check", () => {
    expect(clientFiles.length).toBeGreaterThan(20);
  });
  it.each(clientFiles.map((f) => [path.relative(ROOT, f), f]))("%s", (_rel, file) => {
    const chain = chainToServer(file);
    expect(chain?.map((c) => path.relative(ROOT, c)).join(" → ") ?? null).toBeNull();
  });
});

// WCAG 2.1.1 / axe scrollable-region-focusable: a table that scrolls sideways must be reachable by keyboard.
describe("horizontal scroll regions are keyboard focusable", () => {
  const files = ["app", "components"].flatMap((d) => walk(path.join(ROOT, d))).filter((f) => f.endsWith(".tsx"));
  it.each(files.map((f) => [path.relative(ROOT, f), f]))("%s", (_rel, file) => {
    const bad = (readFileSync(file, "utf8").match(/<div className="[^"]*\boverflow-x-auto\b[^"]*"(?![^>]*tabIndex)[^>]*>/g) ?? []).filter((t) => !/aria-hidden/.test(t));
    expect(bad).toEqual([]);
  });
});

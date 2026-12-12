// @featuretrace:wayfinding — 2.12.0 release check: no loading shell above dashboard pages that redirect on the server.
// Layer: test
// Data flow: app/dashboard/**/loading.tsx (filesystem) (global)
// Related: app/dashboard/page.tsx, tasks/audit/AUD-performance-8.md
import { globSync } from "node:fs";

describe("dashboard loading shell (AUD-performance-8, withdrawn)", () => {
  // A loading.tsx streams its fallback first, so every page's redirect() under it (the /dashboard role redirect, each
  // "wrong role" guard) became a late client-side redirect after a loading flash. Re-add only once guards live in layouts.
  it("negative: no loading.tsx anywhere under app/dashboard", () => {
    expect(globSync("app/dashboard/**/loading.tsx")).toEqual([]);
  });
});

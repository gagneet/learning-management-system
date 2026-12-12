// @featuretrace:area-guards — E2E: a wrong role or a signed-out visit gets a real redirect from the area layout, never a loading screen first.
// Layer: test
// Data flow: login → GET /dashboard/<area> without following redirects → 307 + Location (global)
// Related: lib/area-guard.ts, app/dashboard/*/layout.tsx, app/dashboard/*/loading.tsx
import { test, expect } from "./helpers/test";
import { login } from "./helpers/login";

const status = async (req: { get: (u: string, o: object) => Promise<{ status(): number; headers(): Record<string, string> }> }, url: string) => {
  const r = await req.get(url, { maxRedirects: 0 });
  return { code: r.status(), to: r.headers()["location"] ?? "" };
};

test("negative: signed out, every area answers a redirect to /login", async ({ request }) => {
  for (const area of ["student", "parent", "tutor", "supervisor", "assessor"]) {
    const r = await status(request, `/dashboard/${area}`);
    expect(r.code, area).toBe(307);
    expect(r.to, area).toMatch(/\/login/);
  }
});

test("negative: a student opening the tutor, supervisor, parent and assessor areas is redirected before anything renders", async ({ page }) => {
  await login(page, "student");
  for (const url of ["/dashboard/tutor", "/dashboard/supervisor/fees", "/dashboard/parent", "/dashboard/assessor"]) {
    const r = await status(page.request, url);
    expect(r.code, url).toBe(307);
    expect(r.to, url).toMatch(/\/dashboard$/);
  }
});

test("positive: a tutor's own area renders (200), and /dashboard sends them Home with a real redirect", async ({ page }) => {
  await login(page, "teacher");
  expect((await status(page.request, "/dashboard/tutor")).code).toBe(200);
  const home = await status(page.request, "/dashboard");
  expect(home.code).toBe(307);
  expect(home.to).toMatch(/\/dashboard\/tutor$/);
});

test("edge: a finance admin may enter the supervisor area but not the tutor area", async ({ page }) => {
  await login(page, "finance");
  expect((await status(page.request, "/dashboard/supervisor/fees")).code).toBe(200);
  expect((await status(page.request, "/dashboard/tutor/sessions")).code).toBe(307);
});

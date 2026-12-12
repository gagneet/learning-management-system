# AUD-performance-8: dashboard loading shell; static vs dynamic public pages (P-M8)

Status: Done (2.12.0, PR #263). The loading shell was withdrawn in the 2.12.0 release: under a `loading.tsx` every page's
server `redirect()` (the `/dashboard` role redirect, each wrong-role guard) runs after the fallback has streamed, so it
becomes a late client redirect after a loading flash (found by E2E). Follow-up done after 2.12.0: each area's layout
checks sign-in and roles (`guardArea`, `lib/area-guard.ts`) and the loading screen sits below it, in each area folder. The public-pages decision stands.

## Goal
A dashboard navigation shows a placeholder at once instead of nothing until the server render finishes. Decide whether
the public pages stay dynamic.

## Finding (verified against master fdc3c3e)
- No `loading.tsx` anywhere in `app/`. Correct.
- Every public page is dynamic because `MarketingShell` wraps it in `MarketingSession`, which calls `visitorSession()` →
  `auth()` (cookies). Correct.
- `components/marketing/ExplainerVideos.tsx` said "read at build: the home page is static". Stale.

## Decision: public pages stay dynamic
WEB-9 made the public header right in the first HTML (no signed-in/signed-out flash, works without JS) and checks the
User row so a deactivated user with an old cookie sees the signed-out page. Static pages would lose both. The cost is
46–80 ms of server time with no database query unless a cookie is present, which is cheap at current traffic. The reason
is now written on `MarketingSession`; the stale comment is fixed. Nothing reads the session or the database at build.
Revisit if anonymous traffic grows enough to want the Cloudflare cache.

## Scope
- `app/dashboard/loading.tsx`: a `<main id="main-content">` (the skip link still has a target) holding one
  `role="status" aria-busy="true"` with the text "Loading…" for screen readers; the shapes are `aria-hidden`. Colours from
  the tokens (`bg-line-soft`, `border-line`, `bg-paper`, `rounded-card`; dark variants). The pulse is
  `motion-safe:animate-pulse`, so none under reduced motion. It sits inside the dashboard layout, so the sidebar and
  header stay while the page loads.
- Not changed: `/admin` has no loading shell (not in the finding).

## Tests
- `tests/api/dashboard-loading.test.ts`
  - Neg: no heading and no links (placeholder only).
  - Pos: `role="status"`, `aria-busy="true"`, the "Loading…" text, the `main-content` target.
  - Edge: the pulse is only `motion-safe:`; token colours, no raw grey on light.
- `tests/api/marketing-session.test.ts` (unchanged, still green) covers the public-page cases: signed in shows
  "Go to dashboard"; a deactivated user with an old cookie sees signed-out CTAs; a database error renders signed out.
- The report's E2E with a throttled route was not written: agents can't run a server here, and the unit test pins the
  markup.

# Audit: performance (AetherLearn 2.8.0, 2026-12-11)

Read-only. I read the code, `.next/` build output, prod DB stats with SELECT/EXPLAIN, and the live site via Playwright (one browser, niced, non-GET requests aborted). A subagent audited hot-page data loading; I checked its top findings against the code (H1, H2, M2, M4 and M5 below are confirmed).

**Context:** the server is fast today. All tables are tiny (largest is SessionPlanItem with 2,082 rows; Notification has 3, HelpRequest 3). Every page's server time is 50–135 ms and LCP is under 400 ms. So the findings below are about **bytes on the wire** (fonts, logo, curriculum JS) and **query shapes that grow with data and with open tabs**. None is a "slow for every user now" High.

## Live measurements (median of 3, cold context, Cloudflare SYD edge in front)

The browser ran on the production host itself, so the network path is host → Cloudflare SYD → tunnel → host. Baseline `/api/health` round trip is 28 ms. Real users add their own latency to this.

Column notes: "server" is responseStart − requestStart. "total" is transferred bytes, KB. "JS" is the gzip transfer, with decoded size after the slash. Fonts are 140 KB and CSS is 22 KB on every page.

| Page (role) | width | TTFB ms | server ms | FCP=LCP ms | load ms | total KB | JS KB (decoded) | img KB | requests |
|---|---|---|---|---|---|---|---|---|---|
| `/` anon | 1440 / 390 | 118 / 121 | 80 / 79 | 364 / 284 | 486 / 376 | 908 / 904 | 173 (564) | 547 | 35 / 31 |
| `/` with tutor cookie (visitorSession) | 1440 | 81 | 53 | 260 | 332 | 908 | 173 | 547 | 35 |
| `/login` anon | 1440 / 390 | 88 / 83 | 57 / 51 | 228 / 200 | 285 / 280 | 485 | 161 (519) | 153 | 25 |
| `/features` anon | 1440 / 390 | 84 / 74 | 56 / 46 | 232 / 228 | 283 / 301 | 516 / 504 | 169 | 153 | 45 / 34 |
| `/privacy` anon | 1440 / 390 | 81 / 76 | 53 / 50 | 256 / 228 | 294 / 288 | 508 / 501 | 169 | 153 | 34 / 26 |
| Tutor Home `/dashboard/tutor` | 1440 / 390 | 119 / 199 | 85 / 134 | 292 / 364 | 385 / 441 | 542 / 529 | 188 (609) | 153 | 58 / 40 |
| Live console (tutor) | 1440 / 390 | 117 / 127 | 91 / 92 | 296 / 280 | 376 / 348 | 703 / 688 | **349 (1,138)** | 153 | 61 / 36 |
| Supervisor overview | 1440 / 390 | 157 / 127 | 131 / 98 | 324 / 260 | 390 / 345 | 540 / 527 | 180 (583) | 153 | 63 / 41 |
| Supervisor Today | 1440 / 390 | 104 / 117 | 80 / 90 | 268 / 284 | 328 / 382 | 533 / 517 | 181 | 153 | 58 / 33 |
| Centre admin overview | 1440 / 390 | 139 / 129 | 115 / 97 | 296 / 268 | 361 / 339 | 542 / 527 | 180 | 153 | 66 / 41 |
| Approvals (centre admin) | 1440 / 390 | 87 / 88 | 61 / 61 | 248 / 220 | 321 / 329 | 536 / 525 | 182 | 153 | 61 / 40 |
| Fees (centre admin) | 1440 / 390 | 116 / 106 | 88 / 77 | 296 / 280 | 355 / 371 | 551 / 533 | 184 | 153 | 72 / 42 |
| Transactions (centre admin) | 1440 / 390 | 108 / 119 | 74 / 93 | 280 / 288 | 355 / 388 | 539 / 520 | 184 | 153 | 63 / 36 |
| Finance Home | 1440 / 390 | 205 / 223 | 113 / 118 | 352 / 364 | 429 / 450 | 527 / 524 | 180 | 153 | 44 / 40 |
| Assessor Home | 1440 / 390 | 137 / 101 | 102 / 75 | 288 / 248 | 370 / 320 | 527 / 519 | 186 | 153 | 41 / 33 |
| Super admin Home | 1440 / 390 | 109 / 96 | 85 / 68 | 284 / 244 | 359 / 325 | 534 / 522 | 180 | 153 | 57 / 42 |
| Parent Home | 1440 / 390 | 167 / 108 | 136 / 78 | 380 / 240 | 444 / 321 | 574 / 563 | 186 | 198 | 42 / 30 |
| Student young (5–8) | 1440 / 390 | 135 / 106 | 108 / 80 | 264 / 236 | 371 / 305 | 411 | 184 | 45 | 40 |
| Student middle (9–13) | 1440 / 390 | 152 / 95 | 121 / 71 | 320 / 248 | 388 / 315 | 571 / 564 | 184 | 198 | 45 / 37 |
| Student teen (14+) | 1440 / 390 | 109 / 124 | 78 / 95 | 248 / 228 | 327 / 326 | 527 / 519 | 184 | 153 | 47 / 37 |

Polls and APIs: total ms from the client, median of 5, including the Cloudflare round trip of about 28 ms.

| Endpoint | ms | bytes |
|---|---|---|
| `/api/notifications` (bell, 30 s) | 35–47 | 30 B (empty); 956 B for the tutor |
| `/api/auth/session` (fired twice per page load) | 30–54 | about 240 B |
| `/api/academic/tutor/my-day` (Home, 60 s) | 60 | **20.5 KB** |
| `/api/v1/lesson-marking-queue` (Home mount) | 43 | 1.6 KB |
| Live console RSC refresh (`router.refresh`, 15 s) | 113 (max 229) | 20 KB |

Images and fonts are 293 KB of the roughly 530 KB on every Home (55 %).

## Findings

### High
None. No page is slow for every user today. Server time is under 140 ms everywhere and LCP is under 400 ms from the edge.

### Medium

**P-M1. The whole Skill Map curriculum (506 KB raw, 156 KB gzip) ships to the browser on the live console, the student session page and the student help page.**
- Where: `components/tutoring/TutorConsole.tsx:32` imports `currentPlanItem` from `lib/tutoring/workspace.ts`, which imports `lessonPlanOf` from `lib/curriculum/lesson-plan.ts:12`. That file imports `ALL_STEPS` from `./index` (`:10`) and `PLATFORM_PLANS` (`:11`), so it pulls in all of `maths.ts`, `english.ts` and `bands.ts`.
- Evidence: chunk `.next/static/chunks/399dp8j-06mad.js` (505,994 B; it starts with the SCIENCE/LANG strand tables) is listed only in the client-reference manifests of `dashboard/tutor/sessions/[id]/live`, `dashboard/student/session/[sessionId]` and `dashboard/student/help`.
- Measured: the live console transfers 349 KB of JS (1,138 KB decoded) against 188 KB on tutor Home. That is +161 KB gzip and about +530 KB to parse.
- Why it matters: the console is the page tutors keep open all session, and students load the session page on school tablets.
- Fix: move `currentPlanItem` (and the other pure helpers the client needs) into a dependency-free module, e.g. `lib/tutoring/plan-item.ts`, and import that from client code. Keep `lessonPlanOf` server-only.

**P-M2. Four font families are preloaded on every page (140 KB), and one of them (Inter, 48 KB) is never used.**
- Where: `app/fonts.ts`, `app/layout.tsx:41`.
- Evidence: the `link:` response header preloads 5 woff2 files: Inter 48,260 B, Lexend 39,692 B, JetBrains Mono 31,340 B, and Atkinson 400 and 700 at 11,208 B and 11,364 B.
- `font-inter` appears only in `tailwind.config.ts:103`, `app/globals.css:83` and `app/fonts.ts`. No component uses it.
- Atkinson (`font-read`) is used in 46 student-facing files but is preloaded for staff and the public site too.
- Fix: delete Inter (−48 KB on every first visit). Add `preload: false` to Atkinson, so it still loads where it's used but isn't preloaded on staff and marketing pages.

**P-M3. The header logo is a 157 KB, 731×213 PNG shown at 168×42, on every page. Image optimisation is off.**
- Where: `next.config.ts:7-10` sets `images: { unoptimized: true }`. The logo is used in `components/Header.tsx:39`, `SideNav.tsx:84`, `ParentNav.tsx:42`, `LoginAside.tsx:19` and `Footer.tsx:96`.
- Evidence: the logo is 156,705 B in every role's img total. It is also the preloaded priority image, so it competes with the LCP.
- Public files are served with `cache-control: public, max-age=0`, so every navigation revalidates the logo (`cf-cache-status: REVALIDATED`).
- The home page also serves the two marketing screenshots, 2160 px wide at 195 KB and 116 KB, to 390 px phones with no `srcset`. The home page's img total is 547 KB.
- Fix: re-export the logo at 336×84 (2x), which should be under 15 KB, or as a small SVG. Note that the existing `.svg` logos are 250 KB–1 MB embedded bitmaps; don't use those.
- Then either turn image optimisation on (`unoptimized` removed; `sharp` is needed) or ship pre-sized `.webp` files.
- Give `/aetherlearn-*` and `/marketing/*` a long `Cache-Control` via `headers()` in `next.config.ts` or nginx.

**P-M4. No poll pauses in a background tab.** Each poll costs server work × open tabs × 4 workers.
- `lib/notification-poll.ts:37` runs the bell every 30 s on every page, including public pages for a signed-in visitor (root `Providers`).
- `app/dashboard/tutor/_home/MyDayClient.tsx:40` fetches My Day every 60 s (20.5 KB each time).
- `components/tutoring/TutorConsole.tsx:156` runs `router.refresh()` every 15 s. That re-renders the whole RSC tree: AppShell plus about 10 console queries, 20 KB, measured at 113 ms.
- `components/AutoRefresh.tsx:10` refreshes Supervisor Today every 60 s and the student session page every 30 s.
- `components/tutoring/PresenceReporter.tsx` handles visibility correctly, but only for its own events.
- Overlaps:
  - Tutor Home runs the bell (30 s) and My Day (60 s).
  - The console runs the bell and `router.refresh` (15 s).
  - The student session page runs the bell, AutoRefresh (30 s) and the presence heartbeat (30 s), so 3 timers per student. A group of 6 students sends about 36 requests per minute.
- On top of these, `SessionProvider` (`components/Providers.tsx:25`, no `session` prop) fetches `/api/auth/session` on mount, and again on every window focus. Measured: 2 calls per page load.
- Fix: one guard at the top of each tick, `if (document.hidden) return;`, plus one immediate tick on `visibilitychange` to visible. Put it in `pollNotifications` and `AutoRefresh`, and have the console and MyDayClient reuse `AutoRefresh` or the same guard.
- Optionally pass the server session to `SessionProvider` from the root layout.

**P-M5. Tutor Home fetches and serialises much more than it shows, every 60 s.**
- Where: `lib/academic/tutor-actions.ts:28-40`.
- The query uses `include` without `select`, so it returns every Session column, every StudentSessionEnrollment column, each student's email and avatar, and `attendanceRecords`.
- The view (`MyDayView.tsx`) reads about 8 session fields and `studentEnrollments.length`; `attendanceRecords` is unused.
- Evidence: the poll response is 20.5 KB for one tutor's day.
- Fix: `select` the 8 fields plus `_count: { select: { studentEnrollments: true } }`, and drop `attendanceRecords`. `weekSessions` (`:55-59`) loads enrolment ids only to count them; use `_count` there too.

**P-M6. The "absent last session" flag loads the tutor's whole attendance history.** Called from `tutor-actions.ts:61` and from My Students.
- Where: `lib/tutor-students.ts:75`.
- Code: `attendanceRecords: { where: { session: { tutorId } }, orderBy: { session: { startTime: "desc" } }, take: 1 }`, inside a `user.findMany` over all the tutor's students.
- Without `relationJoins`, Prisma 7 paginates nested `take` per parent in memory. That means every attendance row of every student in this tutor's sessions, about 270 rows today. It grows every week and never shrinks.
- Confidence: "likely". It is inferred from the Prisma runtime; I couldn't confirm it without `pg_stat_statements`, which is not installed.
- Fix: bound the window, e.g. `session: { tutorId, startTime: { gte: now − 8 weeks, lte: now } }`, or use one `DISTINCT ON ("studentId")` raw query.

**P-M7. The supervisor overview pulls raw rows to count them, and the "Year" period pulls two years of them.**
- Where: `lib/supervisor/overview.ts:83-90`.
- `studentSessionEnrollment.findMany({ distinct: ["studentId"] })` runs twice; `distinct` is in memory, so every enrolment row comes back.
- `attendanceRecord.findMany({ select: { status } })` also runs twice, to compute a percentage.
- Fix: `groupBy({ by: ["status"], _count: true })` for attendance, and `groupBy({ by: ["studentId"] })` or a `count(DISTINCT)` for active students.

**P-M8. Every public page is dynamic because of `MarketingShell`, not `not-found.tsx`. There is no `loading.tsx` anywhere.**
- Where: `components/marketing/MarketingShell.tsx:14` wraps every public page in `MarketingSession`, which calls `visitorSession()`, which calls `auth()`, which reads cookies.
- That covers `app/{page,about,contact,support,docs,docs/[role],features,features/[slug],privacy,terms}`.
- `.next/prerender-manifest.json` lists only `/_global-error`, `/icon.png`, `/icon.svg`, `/opengraph-image`, `/robots.txt` and `/sitemap.xml` as static.
- WEB-9's guess was `app/not-found.tsx`. Its `auth()` call makes only `/_not-found` itself dynamic, and doesn't affect other routes.
- The public pages are served `cache-control: private, no-cache, no-store` with `cf-cache-status: DYNAMIC`, so anonymous traffic always reaches Node. It costs 46–80 ms server time and needs no DB without a cookie.
- `components/marketing/ExplainerVideos.tsx:3` says "read at build: the home page is static", which is stale.
- With no `loading.tsx` in `app/`, every dashboard navigation shows nothing until the server render finishes, and `<Link>` prefetch of dynamic routes has no loading shell to prefetch.
- Fix:
  - Either accept dynamic public pages (cheap at current traffic) and just fix the comment, or make them static: drop `MarketingSession`, let `Header`/`DashboardOr` use client `useSession()` (they already fall back to children while loading), and accept a brief signed-in flash.
  - Add `app/dashboard/loading.tsx` with a light skeleton.

**P-M9. Notification queries have no composite index, the table is never pruned, and the poll returns full rows.**
- Where: `app/api/notifications/route.ts:19` runs `where: { userId }, orderBy: { createdAt: 'desc' }, take: 50` with no `select`, every 30 s per tab. `lib/student-news.ts:23` filters `userId, read:false` and sorts by `createdAt`.
- The schema only has `[userId]`, `[read]`, `[createdAt]` and `[type, settledAt]`. There is no delete job.
- It's harmless at 3 rows. It becomes a per-user sort of all history on the most frequent request in the app.
- Fix: a migration adding `@@index([userId, createdAt])`, plus a `select` of the fields the bell renders.

### Low

**P-L1. `proxy.ts` awaits `closeExpiredThrottled()` in the request path.**
- Cost is small. EXPLAIN ANALYZE of the two read queries: LIVE sessions 0.06 ms (`Session_status_idx`); open help on ended sessions 0.07 ms (seq scan of HelpRequest plus PK lookups). Plan-to-result is about 1–4 ms per query through psql.
- It runs at most once a minute per worker, so 4 runs a minute across the cluster, plus the 5-minute cron job doing the same.
- When something is due, the unlucky request also waits for the transaction, `endOpenEnrolments`, the NOT-10 settle and `ensureCatchUpsForSessions`.
- `pg_stat_user_tables` since 2026-12-10 14:34 shows HelpRequest seq_scan 15,862 and Session 15,473, consistent with this poll plus page reads.
- Fix (optional): don't await it in the proxy (`void closeExpiredThrottled()`; it already never throws). A request then never pays for it, and status is at most one request stale.

**P-L2. The NOT-10 `settleNotifications` JSON-path update scans.**
- Plain EXPLAIN gives `Seq Scan on "Notification"`, filter `settledAt IS NULL AND type = 'HELP_REQUEST' AND (data #> '{helpRequestId}') = …`.
- `@@index([type, settledAt])` (`schema.prisma:2000`) will be used once the table grows, and the JSON test then only touches unsettled rows of that type, so it stays small.
- No action now. If unsettled HELP_REQUEST rows ever build up, add an expression index on `(data->>'helpRequestId')` WHERE `type = 'HELP_REQUEST'`.

**P-L3. `visitorSession()` adds one PK lookup per public page view with a cookie.**
- `lib/visitor-session.ts:20` does `user.findUnique` by id. With a cookie, `/` measured 53 ms server time against 80 ms anonymous (noise-level).
- Fine as is.

**P-L4. Same Center/User rows read several times per render; no React `cache()` anywhere in `lib/`.**
- Supervisor Today, refreshed every 60 s, reads Center 5 times: `centreTimezone` 3× in `lib/tutoring/run-sheet-load.ts:32,63,78`, plus `closeSettingsFor` and `supervisorMoneyFor`.
- Student Home reads User 3 times (`AppShell.tsx:46`, `student/layout.tsx:33`, `student-home-data.ts:107`) and Center 3 times.
- `auth()` runs 2–3 times per render.
- Fix: one `cache()`d `centreRow(id)` that the four helpers read, a `cache()`d "me" lookup, and a `cache(auth)`.

**P-L5. Avoidable sequential awaits.**
- `tutor-actions.ts:21` (timezone first, then `numeracy` after the batch).
- `overview.ts`: 4 round trips in a row.
- `student/page.tsx:26`.
- Approvals `page.tsx:53-105` and fees `page.tsx:47-56`: 4–6 chained awaits each.
- Each costs one DB round trip, not per-row.

**P-L6. Favicon is a 279 KB `.ico` (9 sizes).**
- Where: `app/layout.tsx:24-26`, `public/aetherlearn-favicon.ico`.
- Browsers fetch it on first visit, and it's served `max-age=0`.
- `app/icon.png` and `app/icon.svg` also exist; their links don't appear in the HTML head, so they're dead weight.
- Fix: a 16/32 px `.ico` (under 5 KB) and delete the unused icons.

**P-L7. Missing composite `Payment[centreId, paymentDate]`.** The transactions list (sorted by date desc) and the overview revenue query want it. Not needed at 85 rows.

**P-L8. Student Home's homework list keeps the 30 oldest, not the current ones.**
- Where: `lib/student-home-data.ts:134-144` has `orderBy: { dueDate: "asc" }, take: 30` with no date or status filter.
- Once a student has more than 30 assignments, current work and "due this week" drop off.
- It's a correctness bug that comes from the cap.
- Fix: filter to not-handed-in, or due within the last 14 days.

**P-L9. Text is gzipped, not brotli.** `_next/static` returns `content-encoding: gzip` even when br is offered. Enabling Brotli in Cloudflare typically saves 15–20 % on the 170–350 KB of JS.

## Outside this area (noticed, not audited)
- **Opening the assessor Home claims an item.** `app/dashboard/assessor/AssessorQueue.tsx:164-165` POSTs `/api/v1/marking-queue/claim` for the auto-selected first row. My run aborted 6 of these. Just looking at the queue takes a draft `WorkMark`. Pass this to workflow.
- **Duplicate and conflicting security headers on HTML.** `x-frame-options: DENY` and `SAMEORIGIN` both appear, and `x-content-type-options` and `referrer-policy` each appear twice. nginx and `proxy.ts` both set them. Pass this to security.
- Static assets also carry `cache-control` twice (same value; harmless).

## Proposed slices

**AUD-performance-1: keep the curriculum out of client bundles (P-M1).**
- Move `currentPlanItem` and any other client-used pure helpers into a dependency-free module.
- Neg: a test asserting `lib/tutoring/plan-item.ts` has no imports from `lib/curriculum/{index,maths,english,plans,bands}`, as a grep-style unit test.
- Pos: `currentPlanItem` behaves the same; the existing workspace tests are re-pointed.
- Edge: a plan with no items or all items done returns the same as before.

**AUD-performance-2: fonts, logo and icons (P-M2, P-M3, P-L6).**
- Delete Inter, set Atkinson `preload: false`, add a 336×84 logo, a small favicon and long-cache headers for `/aetherlearn-*` and `/marketing/*`.
- Neg: no element on public/staff pages computes `font-family` Inter (Playwright).
- Pos: the `link:` header has 3 font preloads; logo transfer is under 20 KB.
- Edge: a student page still renders `font-read` in Atkinson (loaded on demand); dark theme logo contrast is unchanged.

**AUD-performance-3: polls pause when hidden (P-M4).**
- `document.hidden` guard in `pollNotifications`, `AutoRefresh`, `TutorConsole` and `MyDayClient`, plus a refresh on visible.
- Neg: with `document.hidden` true, a tick does not fetch (vitest with fake timers).
- Pos: a visible tab still polls at its interval.
- Edge: returning to visible fires one immediate refresh, not a burst; a 401 still stops the bell.

**AUD-performance-4: tutor Home query shape (P-M5, P-M6, P-L5 part).**
- Narrow `select` and `_count`, bound the attendance window, and parallelise `numeracy`.
- Neg: the my-day payload has no `email`, `metadata` or `attendanceRecords` keys.
- Pos: `tests/api/tutor-home.test.ts` counts and flags are unchanged.
- Edge: a student whose last session with the tutor is outside the window shows no absence flag; a day with zero sessions works.

**AUD-performance-5: overview counts with groupBy (P-M7).**
- Neg: no `findMany` on enrolments or attendance in the overview.
- Pos: active students and attendance % match the current output on the seed for week/month/year.
- Edge: an empty period gives 0 / "—" and no divide-by-zero.

**AUD-performance-6: notifications index and select (P-M9, P-L2).**
- Migration `@@index([userId, createdAt])`, plus `select` in the GET route.
- Neg: the response has no fields beyond the bell's.
- Pos: the bell renders and orders as before.
- Edge: a user with more than 50 notices still gets the newest 50.

**AUD-performance-7: per-render memoisation (P-L4).**
- `cache()`d `centreRow`, "me" and `auth`.
- Neg: a test that one render of Supervisor Today calls `center.findUnique` once (mocked prisma).
- Pos: timezone, close settings and money flag are unchanged.
- Edge: SUPER_ADMIN with no centre.

**AUD-performance-8: loading shell and the public-page decision (P-M8).**
- Add `app/dashboard/loading.tsx`, fix the stale comment, and decide static vs dynamic marketing.
- Neg: the dashboard shows the skeleton while a slow render is pending (E2E with throttled route).
- Pos: the public pages still show "Go to dashboard" when signed in.
- Edge: a deactivated user with an old cookie sees signed-out CTAs.

**AUD-performance-9: student homework filter (P-L8).** Could join slice 4. Done in AUD-logic-1.
- Neg: 40 old handed-in assignments don't hide a current one.
- Pos: due-this-week is correct.
- Edge: an overdue not-started item older than 14 days still shows.

Optional, not a slice: don't await `closeExpiredThrottled` in the proxy (P-L1); `Payment[centreId, paymentDate]` (P-L7); Brotli at Cloudflare (P-L9).

## Checked and fine
- Server time on every measured page is 46–136 ms and LCP is 200–380 ms at both widths. The bell poll is 35–47 ms (30 B empty). `/api/auth/session` is 30–54 ms.
- `proxy.ts` expiry: throttled, never throws, sets `lastRun` before awaiting (no stampede); its queries are indexed or sub-millisecond.
- `visitorSession`: a single PK lookup, only with a cookie.
- No `await` in a loop on any hot path. The exception is `levelsWithoutTest` (`lib/academic/promotion-readiness-db.ts:45-52`, one query per centre, N only for SUPER_ADMIN all-centres).
- These are paged with count + take: help inboxes, approvals, transactions, the bell (`take: 50`) and Home's help list (`take: 20`). Transactions totals use `aggregate`.
- `countTutorMarking`: 6 parallel counts. Run-sheet loaders select narrowly on `Session[centreId, startTime]`. The parent page is one batch with takes.
- `_next/static` is `max-age=31536000, immutable` and served from the Cloudflare cache (HIT). CSS is one 22 KB gzip file.
- The framework chunks (react-dom and others, about 117 KB gzip) are normal. daily-js (74 KB gzip) loads only on `/dashboard/tutor/sessions/[id]/video`, and katex (78 KB gzip) only on course lesson pages.
- The explainer videos (16 MB and 19.5 MB in `public/videos`) use `preload="none"` with a poster, so nothing downloads until play.
- `PresenceReporter` respects visibility for its own events. `IdleSignOut` and `MultiStudentVideoGrid` 1 s timers are local only, with no network.
- The home page HTML is 112 KB raw and 20 KB gzip, which is normal RSC inline payload.

Scripts and raw data: `(scratch, not kept) performance/measure.mjs`, `results.json`.

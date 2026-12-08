# WF-13b: sign-in time and line endings (WF-13 leftovers)

## Goal
1. Sign-in "takes 4–6 s on the demo server" (WF-13): measure it, find the cause and fix the real part.
2. A `.gitattributes` so every machine, CI and code agent sees LF in the repository (own commit).

## Measurements (production, https://lms.gagneet.com, 2026-12-08, from the server's own network through Cloudflare)

**Server side (curl, per request, teacher@lms.com):** every step is fast.

| Request | Time |
|---|---|
| GET /api/auth/csrf | 0.07–0.12 s |
| POST /api/auth/callback/credentials (bcrypt cost 10, user lookup) | 0.14–0.16 s |
| GET /api/auth/session | 0.07 s |
| GET /dashboard (307 to the role home) | 0.10–0.17 s |
| GET /dashboard/tutor (full HTML, 87 kB) | 0.17–0.30 s |

All seven roles land in under 0.3 s on the server (supervisor 0.21 s, student 0.24 s, assessor 0.18 s). bcrypt rounds are 10,
`AdminLoginLog` is one insert for admin roles only, the jwt callback reads the database only every 5 min, `proxy.ts` closes
expired sessions at most once a minute per process, and nginx `limit_req` uses `nodelay` (it rejects, it never delays).

**In the browser (headless Chromium, the real form, Sign In click → the dashboard's heading on screen):**

| Network | Before |
|---|---|
| No added latency | URL changes at 0.54 s, all settled at 1.2 s |
| 150 ms round trip (a typical remote or mobile link) | heading at **1.9–2.0 s** (teacher, supervisor, student); 49 requests, 35 of them RSC |

**Cause:** the client does everything in series. `signIn(..., { redirect: false })` from `next-auth/react` makes 4 calls
(providers, csrf, callback, session), then `router.push("/dashboard")` **and** `router.refresh()`: two RSC fetches of
`/dashboard` plus one of the page left behind, the RSC redirect to `/dashboard/tutor`, a second fetch of it, and the sidebar's
13 links prefetched twice (the refresh throws the first round away). At 150 ms per round trip that is ~2 s; on a phone with a
slower link and CPU it is the reported 4–6 s. The server is not the bottleneck.

## Change
- `LoginForm`: after a successful `signIn` go to `/dashboard` with a normal page load (`window.location.assign`) instead of
  `router.push` + `router.refresh`. One document request; the server's 307 sends it to the role home, the page streams in, and
  the root layout is rendered with the new session (which is why `refresh` was there).
- The submit logic is `signInAndOpenDashboard()` in `app/login/sign-in.ts` (testable without a DOM). The button keeps
  "Signing in…" while the dashboard loads instead of flipping back to "Sign In".

**After (simulated in the same browser: the same 4 next-auth calls, then `location.assign("/dashboard")`, 150 ms RTT):**
heading at **1.12–1.37 s** (teacher 1.12–1.18 s, supervisor 1.12 s, student 1.37 s): about 0.7 s (~40 %) less.

**Not done (deliberately)**
- A server action calling the server-side `signIn` would cut the 4 auth calls to 1 (~0.5 s total), but it posts to `/login`,
  outside nginx's strict `lms_login` zone (20/min on `/api/auth/callback/credentials`). It needs an nginx change (a POST-only
  zone on `/login`) deployed with it; left as a follow-up.
- The dashboard's sidebar prefetches 13 dynamic pages on every load (~35 RSC requests until idle). It does not delay the
  heading, so it stays.

## Re-measure after deploy
Run the browser script in the PR description (or log in with DevTools → Network → "Slow 4G"/custom 150 ms) and compare
"Sign In click → dashboard heading". Expected: ~1.1–1.4 s at 150 ms RTT (was ~2 s), and no second `/dashboard?_rsc` request.

**Measured on 2.0.0 (deployed, 2026-12-08)**, headless Chromium against https://lms.gagneet.com, the real form:

| Account | No added latency | 150 ms added |
|---|---|---|
| teacher@lms.com | 0.69 s (29 requests) | 1.24 s (33) |
| parent1@lms.com | 0.56 s (28) | 1.19 s (32) |
| supervisor@lms.com | 0.63 s (28) | 1.20 s (32) |

Server side with curl: credentials callback 0.15–0.17 s, `/dashboard` → role home 0.17–0.28 s. The estimate held (about 0.8 s
saved at 150 ms). The remaining time is next-auth's four client calls and the page itself; the one-request server sign-in
(~0.5 s) would need a matching rate-limit rule in `config/nginx/lms` deployed with it, and is left out.

## Tests
- `tests/api/login-sign-in.test.ts`: success opens `/dashboard` (once, no client router); wrong password → "Invalid email or
  password" and no navigation; a thrown error → the generic message and no navigation; `signIn` gets `redirect: false`.

## Line endings
- `.gitattributes`: `* text=auto eol=lf`, and `binary` for the image, font, PDF, archive and database-dump types in the repo.
- `git add --renormalize .` changed no file: every text file in the index is already LF (`git ls-files --eol` shows no
  `i/crlf` or `i/mixed`), and the 16 binaries (10 png, 2 ico, 2 pdf, 2 docx) are stored as `-text`. A Windows checkout with
  `core.autocrlf=true` now still checks out LF and stops showing every file as modified.

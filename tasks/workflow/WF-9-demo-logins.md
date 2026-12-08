# WF-9: The public demo does not hand out a super admin (left as is by the owner's decision on 2026-12-08; P0 when reopened)

**Seen**: https://lms.gagneet.com/login shows "Try a demo account". "Admin" is `admin@lms.com`, a SUPER_ADMIN ("Welcome, Super
Admin! Global Admin Overview"): all users in all centres, the audit log, admin login logs with IP addresses, centre settings,
fees. Its password is in the page source and in `lib/demo-accounts.ts`. Anyone on the internet can use it, change or delete
data, and create accounts. `DEMO_LOGINS` is on by design for the pre-launch server; the README says production credentials were rotated,
but the demo passwords still work for every listed account.

**Options** (pick one)
1. Remove "Admin" from the demo list and give `admin@lms.com` a private password; add a "Centre admin" demo account limited to the demo centre
2. Keep it, but make demo accounts read-only for destructive and privileged actions (user create/delete, role change, settings, refunds)
3. Put the whole demo server behind a shared password or an IP allowlist in nginx

**Also**
- There is no Centre Admin or Finance Admin demo login, so "Today in the centre" as a centre admin and the money switch (D5) cannot be tried from the login page
- Demo data drifts as visitors use it (this walkthrough left a session, a catch-up and an absence): a nightly re-seed job, and a line on the login page saying so
- Twice in the walkthrough a click on a demo button within ~2 s of the page loading filled nothing, and Sign In then did nothing
  visible. A scripted click worked. Likely the buttons are inert until hydration; not reproduced by hand. If confirmed: render the
  demo buttons as a small server form, or disable them until hydrated

**Acceptance (option 1)**
- No account offered on the public login page has a role above CENTER_ADMIN, and none can reach another centre
- `tests/api/demo-accounts.test.ts` fails if a SUPER_ADMIN email is added to the list
- The seeded super admin password comes from the environment, never from the repository

**Tests**
- Negative: SUPER_ADMIN in ACCOUNTS → test fails; `DEMO_LOGINS=false` → list empty (exists)
- Positive: each demo account signs in and lands on its role's Home (extend `tests/login.spec.ts`)
- Edge: demo centre admin cannot open `/admin/login-logs` for other centres

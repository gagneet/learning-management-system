# WEB-9 Signed-in visitors on the public site

**Status (2026-12-11):** Done (2.8.0, PR #212). Labels ux, accessibility; milestone 7.

## Found (code at 2.7.0)
- Signed-in people can open every public page. The pages are the same for everyone; only the header changes:
  **Sign In** and **Book a demo** give way to **Go to dashboard** and the account menu (`components/Header.tsx`).
- On a phone (< 640 px) **Go to dashboard** is hidden (`hidden sm:inline-flex`) and the account menu has no dashboard
  item (Profile, Settings, Reading, Guide), so a parent on a phone has no way back except the browser's Back button.
- The header reads the session in the browser (`useSession`, no initial session in `Providers.tsx`), so a signed-in
  visitor first sees **Sign In** / **Book a demo** for a moment, then the header changes.
- `/login` shows the sign-in form to someone already signed in. Signing in again as another person replaces the session
  without saying so.
- Home's **Book a demo** buttons and the demo band still ask a signed-in parent to book a demo.

## Scope
- Phones: **Go to dashboard** in the mobile menu and as the first item of the account menu.
- No header flash: the public pages (only `MarketingShell`, not the root layout) wrap their content in a
  `SessionProvider` given the server session (`components/marketing/MarketingSession.tsx`, `lib/visitor-session.ts`),
  so the first HTML is right with or without JavaScript. A deactivated user with an old cookie counts as signed out.
  The marketing pages were already dynamic (ƒ) at 2.7.0 (most likely because `app/not-found.tsx` calls `auth()`), so
  this costs no static rendering. Button classes moved to `components/marketing/styles.ts` so client components don't
  import the server shell.
- `/login` when signed in: "You're signed in as {name}." with **Go to dashboard** and **Sign out**; no form.
- Demo band and the hero buttons: signed in → **Go to dashboard** (staff, parents) instead of **Book a demo**.

## Tests
- Negative: a signed-out visitor sees no dashboard link and still gets the form at `/login`.
- Positive: signed in at 390 px, the dashboard link is reachable from the menu; `/login` shows the signed-in notice.
- Edge: a deactivated user with an old session cookie (sign-in blocked) sees the form, not the notice.

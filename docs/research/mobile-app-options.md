# A phone app for parents and supervisors: PWA, wrapper or native?

Research note, 2026-12-08. Read-only against `master` at c41e3f7 (2.0.0-beta.9, before 2.0.0). No code changed, nothing run.

The product owner asked: *"We also need a basic functionality mobile app for this for Parents and Supervisors maybe?
Explore and research that path and analyze the usefulness and requirement. Or does the web application work with a
wrapper?"*

**Short answer:** the web app already does most of the job on a phone. What it lacks is a way to **reach** a parent or
supervisor when something happens. Make AetherLearn an installable PWA with Web Push. This is a small change to the
current Next.js app (about 1.5 to 2 weeks) and covers Android, iPhone (iOS 16.4+, once the user adds it to the Home
Screen) and desktop. A Play Store listing via a Trusted Web Activity is cheap and can follow. An iOS App Store wrapper
(Capacitor) is the only expensive step that carries review risk. Build it only if centres tell us families will not use
"Add to Home Screen". A separate React Native app is not worth it for the jobs in scope.

---

## 1. What exists today

### PWA basics: none

| Item | State | Where |
|---|---|---|
| Web app manifest | **None.** No `app/manifest.ts`, no `manifest.json` | `app/` |
| Icons | Favicon (`.ico`, `.png`, `.svg`) and `app/icon.png`. `apple: '/aetherlearn-favicon.png'` is set, but there are no 192/512 or maskable icons and no 180 px apple-touch icon | `app/layout.tsx:13-17`, `public/` |
| Viewport / theme colour | Next's default viewport only. No `viewport` export, no `themeColor`, no `appleWebApp` metadata | `app/layout.tsx` |
| Service worker | **None.** No `sw.js`, no Serwist/next-pwa, no `serviceWorker.register` anywhere | — |
| Offline | None, and none is planned. The requirements research ranks offline as "P2 PWA" for *student* submissions (append-only events first) | `docs/research/australian-tutoring-platform-requirements.md` §UX |
| Push | **None.** There is no `web-push` dependency and no subscription model | `package.json`, `prisma/schema.prisma` |
| Proxy | `proxy.ts` matches every path except `_next/static`, `_next/image`, `favicon.ico` and `api/health`. It forces HTTPS, runs `closeExpiredThrottled()` and sets `X-Frame-Options: DENY`. A future `/sw.js` and `/manifest.webmanifest` would go through it, which works but wastes a call | `proxy.ts:9-51` |

### Notifications: in-app only, polled

- One `Notification` table (`prisma/schema.prisma:1942`): type, title, message, link, priority, read.
- Typed templates live in `NOTIFICATION_TEMPLATES` (`lib/notifications.ts`), and `createNotification()` builds a row from one.
  **No single function both writes and delivers.** About 10 call sites call `prisma.notification.create(...)`
  themselves: help requests, absences (reported and withdrawn), tickets and ticket replies, promotion tests, lesson
  completions, session reports (`lib/tutoring/session-report-db.ts:103`) and the unresolved-sessions job
  (`scripts/remindUnresolvedSessions.ts:77`).
- `NotificationProvider` polls `/api/notifications` every 30 s while a tab is open (`components/NotificationProvider.tsx:54`).
  Nothing reaches a parent or supervisor whose browser is closed.
- Email exists for one event. `sendEmail()` (`lib/email.ts`) sends plain-text SMTP, does nothing without
  `EMAIL_SERVER_HOST`, and is used for released session reports.
- Templates exist for `SESSION_STARTING` and `SESSION_CANCELLED`, but **nothing sends them**: there is no caller and no job.
  No invoice-due notification exists. Supervisors are not told when a report is waiting for review.
  They get only `SESSIONS_UNRESOLVED_CENTRE`.

### Auth

NextAuth v5 uses credentials with a JWT session in a cookie (`lib/auth.ts`, `trustHost: true`). This works unchanged in
a browser, an installed PWA and a WebView that loads the live site. It does **not** suit a separate native app, which
would need bearer tokens, a token endpoint, refresh and revocation. On iOS an installed web app has its own storage,
separate from Safari, so the user signs in once more after installing.

### Phone layout

- The **parent shell** (`components/shell/ParentNav.tsx`) is a sticky 72 px top bar holding the logo, a horizontally
  scrolling tab list, the child switcher, the bell and the account menu. Touch targets are 44 px on coarse pointers. It
  is usable on a phone, but the logo, the tabs and three controls share one row at 390 px, so the tab strip gets little
  room.
- The **staff shell** (`SideNav`) is a 232 px sidebar on `lg` and a drawer on phones (`SideNav.tsx:109-113`), with
  `TopBar` above it. This is fine on a phone.
- **Tables:** `app/dashboard/parent/payments/page.tsx` and `payments/[id]/page.tsx` render `<table>` with no
  `overflow-x-auto` wrapper. So do `supervisor/governance/audit` and `fees/invoices/[id]`. These may overflow on a
  phone; check them on a device.
- **Tests:** `tests/touch-targets.spec.ts` runs at 820×1180 (tablet). **No Playwright project uses a phone viewport**,
  so nothing tests the parent pages at phone width.
- The 2026 requirements research already says "Parents are mostly on phones" and asks for a mobile-first digest.

### The jobs a phone would serve

| Role | Job | Screen today | Is a notification sent? |
|---|---|---|---|
| Parent | What's next / is my child in session now | `/dashboard/parent`, `/dashboard/parent/sessions` | No (`SESSION_STARTING` exists but nothing sends it) |
| Parent | Report absent / late / online; take an absence back | `ReportAbsenceButton`, `WithdrawAbsenceButton` | Tutor is told (in-app) |
| Parent | Read the session report | `/dashboard/parent/reports/[id]` | In-app + email on release |
| Parent | Ask the tutor about a session | `AskAboutSession` → ticket | Tutor told; parent told on reply (in-app) |
| Parent | See an invoice and how to pay (bank / BPAY / at centre; no online payment yet) | `/dashboard/parent/payments[/id]` | **None** |
| Parent | Assessment and progress | `/dashboard/parent/assessment` | Promotion events (in-app) |
| Supervisor | Today in the centre | `/dashboard/supervisor/today` | — |
| Supervisor | Help requests | `/dashboard/supervisor/help[/id]` | Tutor only |
| Supervisor | Release session reports | `/dashboard/supervisor/reports` | **None** (held reports pile up silently) |
| Supervisor | Approvals (refunds) | `/dashboard/supervisor/governance/approvals` | **None** |
| Supervisor | Never-started sessions | Today / resolve | `SESSIONS_UNRESOLVED_CENTRE` after 24 h (in-app) |
| Supervisor | Tickets | `/dashboard/supervisor/tickets` | Tutor/asker only |

Every one of these is a short read, or a tap or two. None needs the camera, offline storage, Bluetooth or background
location. **The value a phone app adds is the push notification, plus an icon on the home screen.**

---

## 2. The options

### (a) Progressive Web App + Web Push

- **Install:** Android Chrome and desktop Chromium show their own install prompt once a manifest and HTTPS are in
  place. iOS has no install prompt (`beforeinstallprompt` is unsupported). The user taps Share → Add to Home Screen.
  Since iOS 26, every site added this way opens as a web app by default.
- **Push:** supported in Chromium, Firefox and Safari on macOS 13+. On **iOS/iPadOS 16.4+** it works **only for
  Home Screen web apps**: the manifest must say `display: standalone`, and permission must be asked in response to a tap.
  It is delivered through APNs and does not need an Apple Developer account. Notifications respect Focus modes, and the
  icon can show a badge (`setAppBadge`). Declarative Web Push (iOS 18.4+) can show a notification without the service
  worker running, which makes delivery more reliable.
- **iOS limits:** if the user taps "Don't Allow", iOS will not show the prompt again. There is no Background Sync and
  no share target. Some commentators still call web apps second-class on iOS.
- **EU:** Apple planned to drop Home Screen web apps in the EU in iOS 17.4 and reversed the decision before release
  (March 2024). This is not a concern for Australia, but it shows the platform can be withdrawn.
- **Next.js:** the official guide (updated 2026-11-23) covers `app/manifest.ts`, VAPID keys with `web-push`, a
  service worker, and `sw.js` headers. It notes that the install prompt does not need offline support.
- **Cost here:** low. One codebase, no store review, updates ship with every deploy.

### (b) A thin native wrapper of the live site (Capacitor / WKWebView shell)

- **Apple 4.2 Minimum Functionality:** *"Your app should include features, content, and UI that elevate it beyond a
  repackaged website. If your app is not particularly useful, unique, or 'app-like,' it doesn't belong on the App Store."*
  4.2.2 adds that apps shouldn't be primarily "web clippings ... or a collection of links". Developer-forum threads from
  2025–2026 show Capacitor/WebView apps rejected under 4.2. Some were still rejected after adding push, location or a
  custom Swift plugin. Apple never says how much native is enough.
- **What reviewers look for:** native push, biometric unlock, native navigation or tab bar, deep/universal links, and
  offline or error screens. A login-only app also needs a demo account in the review notes.
- **Push in a wrapper:** this does **not** reuse Web Push. You need `@capacitor/push-notifications` with APNs on iOS and
  FCM on Android, a device-token table, and a second sending path. Developers report that push fails when the shell
  loads a remote `server.url` instead of bundled assets.
- **Google Play:** Google removes "webview spam" (apps whose main purpose is driving traffic to a site) and applies its
  minimum-functionality policy. It asks what users can do better in the app than on the web.
- **Cost here:** about 2–4 weeks to the first approved build. After that there are two store accounts (Apple US$99/yr,
  Google US$25 once), store listings, privacy labels / Data safety forms, review cycles for every native change, and
  SDK upgrades each year.

### (c) React Native / Expo app on the existing API

- It would rebuild about 15 parent and supervisor screens, and every later change to them, a second time.
- Most data loads in server components, not through API routes. Many pages have no JSON endpoint to call.
- NextAuth credentials uses cookie JWTs. A native app needs bearer tokens, refresh, revocation, and a CSRF-safe split
  between cookie and token routes. Every centre-scoping rule (`centreId` from the session) has to be checked again on
  the token path.
- **Cost:** 2–3 months for a first version, plus permanent duplicated maintenance. This is justified only by things the
  web can't do, and none of the jobs above need any.

### (d) Trusted Web Activity (Android)

- Bubblewrap turns the PWA into a Play Store App Bundle that runs the site full-screen in Chrome. Ownership is checked
  through `/.well-known/assetlinks.json`, and the site must meet PWA installability.
- Web Push keeps working, and Chrome passes the app's notification permission to the site. The web code stays the same.
- **Cost:** 1–2 days once the PWA exists, plus a Play listing. Review risk is lower than (b) because Google promotes TWAs
  for PWAs, but the webview-spam / minimum-functionality policies still apply to a thin site.

### What comparable products ship

| Product | Audience | What families get |
|---|---|---|
| Xplor Home (Melbourne) | Childcare / OSHC parents | Store app: bookings, learning journal, messages, fees/CCS. Also at home.myxplor.com |
| Storypark for Families | Childcare parents | Store app with per-type push and email settings |
| Kindyhub | Childcare parents | Store app |
| Compass School Manager | AU schools | Store app: absence notes, alerts on the home screen, news, messages; also usable in a browser |
| Seesaw Parent & Family | Schools | Store app; outside US/Canada push is the only alert channel (no SMS) |
| Kumon Connect | Tutoring franchise | Web app opened from a Home Screen shortcut on the child's tablet; parents follow progress on a phone |
| Teachworks / TutorCruncher | Tutoring-business software | **Web portal only.** The 2019 Teachworks app request is still "Not Planned" (per a competitor's comparison) |
| Small tuition centres (e.g. Wang Learning Centre, ProLearning Parent) | Single centres | White-label store apps |

AU parents of children in **childcare and school** expect a store app with push, because that is what Xplor, Storypark
and Compass trained them on. **Tutoring** platforms, our direct category, mostly ship a mobile-friendly portal, and
Kumon itself uses a home-screen web app. iOS is roughly 55–65% of AU mobile traffic (StatCounter 2025–26), so iPhone
needs to work well, and iPhone is where the "Add to Home Screen" step costs the most.

### Comparison

| | (a) PWA + Web Push | (d) TWA (Play) | (b) Capacitor wrapper | (c) React Native |
|---|---|---|---|---|
| Effort for this codebase | **~1.5–2 wk** | +1–2 days on (a) | +2–4 wk on (a) | 2–3 months |
| Push | Android, desktop; iOS only after Add to Home Screen | Yes (Web Push via Chrome) | Yes, native APNs/FCM (second pipeline) | Yes, native |
| Offline need | None for these jobs | None | None | None |
| Store presence | No | Play only | Both | Both |
| Review risk | None | Low | **High on iOS (4.2)** | Low |
| Maintenance | Same as the site | Bubblewrap update yearly | Native SDKs, two stores, reviews | Second UI forever |
| Accessibility | Existing WCAG work (axe tests) carries over | Same | Same, with WebView quirks | Rebuilt from scratch |
| Auth | Unchanged | Unchanged | Unchanged (cookies in WebView) | Token auth to build |

### Australian privacy

- The parent and supervisor app is aimed at adults, but its notifications carry **children's personal information**:
  a name, absences, outcomes. Web Push payloads are encrypted end to end (RFC 8291), but they are shown on a lock
  screen. Keep push text short ("New session report ready"). Put the child's name and detail behind the tap, or let the
  centre choose.
- The **Children's Online Privacy Code** must be registered by 10 Dec 2026. The draft targets nudge techniques, which
  is a reason to keep pushes transactional, never marketing or streak nagging. It also applies APP-grade handling,
  which covers a push-subscription table (personal data: device endpoint, user agent).
- Store apps add obligations: Apple privacy labels and Google Data safety forms. Third-party push SDKs (OneSignal,
  Firebase analytics) send data offshore and need APP 8 cross-border treatment. Sending Web Push straight from our
  server with `web-push` avoids a third-party processor holding the data. The browser vendor's push service (Apple,
  Google, Mozilla) still relays the encrypted message.

---

## 3. Which jobs gain from push and which do not

**Worth pushing (transactional and time-sensitive):**

| Event | To | Status today |
|---|---|---|
| Session report released | Parent | Notification + email exist; add push |
| Session starting soon / in session now / cancelled | Parent | Templates exist; **need a sender** (job or on status change) |
| Your child was marked absent (no notice given) | Parent | New; the most useful safety alert, like Compass's unexplained-absence alert |
| Reply to your question / ticket | Parent | `TICKET_REPLY` exists; add push |
| Invoice issued / due in 3 days / overdue | Parent | **New** template + daily job |
| Reports waiting for review (digest, e.g. 17:00) | Supervisor | **New**; held reports otherwise go unseen |
| Refund awaiting approval | Supervisor / centre admin | **New** |
| Sessions never started (24 h) | Supervisor | `SESSIONS_UNRESOLVED_CENTRE` exists; add push |
| Help request escalated / unanswered for N min | Supervisor | Optional; tutors handle help in the room |

**Not worth building for phones:** offline mode (every job reads live data), a native in-app payment flow (there is
no online payment provider yet; the invoice page shows bank/BPAY details), assessment analytics and KPI dashboards on
a phone (desk work), biometrics (only matters for a store app), and anything for tutors or students (they use centre
devices or tablets).

**Fix in the mobile web regardless:** wrap the parent payments tables (and the audit/invoice tables) in
`overflow-x-auto` or switch them to stacked cards. Give the parent top bar a bottom tab bar or a compact menu on
phones. Add a 390×844 Playwright project for the parent and supervisor pages.

---

## 4. Recommendation

### Phase 0: installable (0.5–1 day)

- `app/manifest.ts` (`MetadataRoute.Manifest`): `id: "/"`, `name: "AetherLearn"`, `short_name`, `start_url:
  "/dashboard"`, `display: "standalone"`, `background_color`/`theme_color` from `lib/design/tokens.ts`, icons 192, 512
  and 512-maskable.
- `public/icons/`: icon-192.png, icon-512.png, icon-maskable-512.png, and apple-touch-icon 180 px (iOS prefers it over
  manifest icons).
- `app/layout.tsx`: `export const viewport = { themeColor, viewportFit: "cover" }` and `metadata.appleWebApp = {
  capable: true, title: "AetherLearn", statusBarStyle: "default" }`. Add safe-area padding to the sticky headers.
- `proxy.ts` matcher: exclude `sw.js|manifest.webmanifest|icons/`.
- An "Install the app" help card for parents (iOS Share → Add to Home Screen steps), shown only when not standalone.

### Phase 1: Web Push (about 1–1.5 weeks, test first)

- **Model** `PushSubscription` with `id`, `userId` (cascade), `centerId`, `endpoint` (unique), `p256dh`, `auth`,
  `userAgent`, `createdAt`, `lastUsedAt`. It needs one migration and is centre-scoped for audit and erasure. Add
  per-type opt-outs in `User.settings` JSON (or a small `NotificationPreference`) for "reports", "sessions",
  "invoices" and "centre alerts".
- **Dependency** `web-push`. VAPID keys `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` go in
  `.env.production.template` **and** `ecosystem.config.cjs` (PM2 does not read `.env`).
- **API** `app/api/push/subscriptions/route.ts`: POST saves the browser's subscription for `session.user.id` and DELETE
  removes it by endpoint. The user always comes from the session, never from the body.
- **Service worker** `public/sw.js` (about 40 lines, no library): `push` shows `title/body/icon/badge` with `tag` =
  type+id so repeats replace each other. `notificationclick` focuses an open window or opens `data.link`, allowing
  same-origin paths only. Serve it with `Cache-Control: no-cache` via `next.config.ts` `headers()`.
- **One delivery path** `lib/notify.ts` → `notify(type, userId, data)`: write the `Notification` row (from
  `createNotification`), then send push to that user's subscriptions if the type is push-worthy and not opted out.
  Delete the subscription on HTTP 404/410. Never throw; push is a copy of the in-app item, like `sendEmail`. Move the
  ~10 `prisma.notification.create` call sites onto it. This one change is most of the work, and it is worth doing
  anyway.
- **New senders:** `SESSION_STARTING` (fold into the existing 5-minute `job:closeExpiredSessions` cron or a sibling, and
  dedupe per enrolment), the "marked absent without notice" alert on attendance save, a daily `job:invoiceReminders`,
  and a supervisor "reports awaiting review" digest.
- **UI:** a "Phone notifications" toggle in the account menu / settings. It must be a button: iOS needs the user's tap
  before it shows the prompt. Explain before asking, because a "Don't Allow" is final on iOS.
- **Tests:** Vitest for `notify()` (push sent and row written; opt-out; 410 cleanup; no cross-user subscription), and
  for the subscription route (401, body `userId` ignored). Playwright checks that the manifest is served and valid.
- FeatureTrace tag `push-notifications` across manifest, sw, route, `lib/notify.ts` and the jobs.

### Phase 2 (optional, on demand): store presence

- **Play Store via TWA** (1–2 days): Bubblewrap, `public/.well-known/assetlinks.json`, Play listing and Data safety.
  Do this if centres ask "is it on the store?"
- **App Store via Capacitor** (2–4 weeks + ongoing): do this only with evidence (e.g. more than ~30% of iPhone parents
  not installing after a term, or a large centre requiring it). For a fair chance under 4.2 it needs native APNs push
  (second sender beside Web Push), Face ID unlock, universal links (`apple-app-site-association`), a native tab bar
  and offline screen, and a demo account for review. Budget for at least one rejection.

### Not recommended

React Native / Expo. It doubles the UI and adds token auth, and none of the in-scope jobs need native capabilities.

### Risks

- **iOS friction:** push needs Add to Home Screen first. Some parents won't do it, so email stays the fallback for
  report-ready and invoice alerts. A wrapper is the remedy if the uptake numbers say so.
- **Notification fatigue:** default to a few high-value types. Batch supervisor alerts into a digest.
- **PM2 cluster:** jobs that send pushes must run once (cron script), not inside each of the 4 workers (the proxy
  throttle is per-process).
- **Lock-screen privacy:** keep child detail out of push text by default.

### Decisions for the owner

1. Is PWA + Web Push enough for now, with a store app only on evidence? (recommended)
2. Which pushes are on by default for parents (report ready, session starting, marked absent, invoice due, ticket reply)
   and for supervisors (reports to review, approvals, unresolved sessions)? Should a supervisor get a daily digest or
   every alert?
3. Lock-screen text: generic ("New report ready") or with the child's first name? Should the centre choose?
4. Invoice reminders: when (on issue, 3 days before due, overdue)? Do they replace or add to any email the centre
   already sends?
5. Play Store listing via TWA straight after Phase 1, or wait until asked?
6. Who would own Apple/Google developer accounts and listings: the platform or each centre (white-label)?

---

## Sources

- Next.js, *How to build a PWA with Next.js* (updated 2026-11-23): https://nextjs.org/docs/app/guides/progressive-web-apps
- WebKit, *Web Push for Web Apps on iOS and iPadOS*: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- WebKit, *Meet Declarative Web Push*: https://webkit.org/?p=16535
- Maximiliano Firtman, *iOS PWA Compatibility*: https://firt.dev/notes/pwa-ios/
- Forrester, *Web push comes to iOS but web apps are still second class*: https://www.forrester.com/blogs/web-push-comes-to-ios-but-web-apps-are-still-second-class/
- OneSignal, *Web push for iOS*: https://documentation.onesignal.com/docs/web-push-for-ios
- Apple, *App Review Guidelines* (2.5.6, 4.2, 4.2.2, 1.3, 5.1.4): https://developer.apple.com/app-store/review/guidelines/
- Apple Developer Forums, 4.2 rejections of WebView/Capacitor apps: https://developer.apple.com/forums/thread/835422, https://developer.apple.com/forums/thread/776308, https://origin-devforums.apple.com/forums/thread/835821, https://developer.apple.com/forums/thread/829592
- Apple Developer Forums, push with a remote-URL wrapper: https://developer.apple.com/forums/thread/789719
- MobiLoud, *App Store review guidelines for WebView wrappers*: https://www.mobiloud.com/blog/app-store-review-guidelines-webview-wrapper
- Android Developers Blog, *Developer tips and guides: common policy violations* (webview spam): https://android-developers.googleblog.com/2020/10/developer-tips-and-guides-common-policy.html
- Median, *Will Google Play approve my WebView app?*: https://median.co/blog/will-google-play-approve-my-webview-app
- web.dev, *Using a PWA in your Android app* (TWA): https://web.dev/articles/using-a-pwa-in-your-android-app
- Thinktecture, *Bubblewrap: publish your PWA in the Play Store*: https://www.thinktecture.com/en/pwa/twa-bubblewrap
- Chromium, *Android Web App Architectures (WebAPK and TWA)* (notification permission delegation): https://chromium.googlesource.com/chromium/src/+/main/components/webapps/docs/android_architecture.md
- Capacitor, *Push Notifications API*: https://capacitorjs.com/docs/apis/push-notifications
- TechCrunch, *Apple reverses decision about blocking web apps on iPhones in the EU*: https://techcrunch.com/2024/03/01/apple-reverses-decision-about-blocking-web-apps-on-iphones-in-the-eu/
- MacRumors, *Apple walks back decision to disable EU web apps*: https://www.macrumors.com/2024/03/01/apple-walks-back-decision-to-disable-eu-web-apps/
- Xplor Home (App Store AU): https://apps.apple.com/au/app/id1479657396 ; YMCA SA on Xplor: https://sa.ymca.org.au/what-we-do/oshc/about-oshc/xplor
- Storypark, *Notification settings for Storypark for Families*: https://help.storypark.com/en/articles/2067440-notification-settings-for-storypark-for-families
- Seesaw, *How to manage family account notifications*: https://help.seesaw.me/hc/en-us/articles/206528005
- Seesaw Parent & Family (App Store): https://apps.apple.com/app/id930565469
- Compass, *A guide for parents & families*: https://www.compass.education/guide/ ; school guide (absence notes and alerts): https://fortitudevalleyssc.eq.edu.au/OurSchool/Absences/Documents/compass-parent-absence-guide.pdf
- Kumon, *How Kumon Connect works*: https://www.kumon.com/resources/how-kumon-connect-works/
- Teach 'n Go, *Which school management platforms offer a real mobile app?* (Teachworks/TutorCruncher web-only; competitor source): https://www.teachngo.com/blog/mobile-friendly-school-management-apps
- Wang Learning Centre (App Store): https://apps.apple.com/us/app/id6451388257 ; ProLearning Parent: https://apps.apple.com/id/app/prolearning-parent/id6449227823
- StatCounter, *Mobile OS market share Australia*: https://gs.statcounter.com/os-market-share/mobile/australia ; Red Search summary: https://www.redsearch.com.au/resources/ios-android-mobile-operating-system-statistics-australia/
- OAIC, *Children's Online Privacy Code*: https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code ; *Counting down to the Children's Code*: https://www.oaic.gov.au/news/blog/counting-down-to-the-childrens-code-what-we-heard,-and-what-changed
- In-repo: `docs/research/australian-tutoring-platform-requirements.md` (parents mostly on phones; notifications in-app only; offline P2).

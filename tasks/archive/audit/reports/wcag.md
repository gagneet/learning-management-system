# Audit: accessibility, WCAG 2.2 AA (`wcag`), AetherLearn 2.8.0, 2026-12-11

Read-only. Live site https://lms.gagneet.com with the demo accounts. Every non-GET request was aborted by a Playwright route guard except the NextAuth sign-in, so nothing was saved. The guard blocked 20 presence pings, 4 marking-queue claims and Cloudflare RUM beacons. Scripts and raw output are in `(scratch, not kept) wcag/`: `scan.mjs`, `results.jsonl`, `manual.mjs`, `manual.jsonl`, `check2.mjs`, `check2.json`.

**Method**
- **Automated:** axe-core 4.14.1 with tags wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa, run with `@axe-core/playwright`. Each page was scanned at 1440 px and 390 px, in the Light, Gray and Dark themes: 12 public pages and 55 signed-in pages, about 400 scans in all.
- **How the theme was set:** for signed-in users the theme comes from `session.user.themePreference` (`contexts/ThemeContext.tsx`), so it cannot be overridden from localStorage. After hydration I applied the classes from `applyThemeMode` on `<html>` (theme-*, dark, color-scheme, data-theme) myself, which matches what `ThemeContext` does, and saved nothing to the server. Public pages used the `themeMode` localStorage key, which is the real mechanism. One limit: components that branch on `themeMode` in JS rather than CSS would not re-render. I found none in the scanned pages.
- **Manual checks:** a Playwright-driven sample covering the public home, `/login`, `/contact` and one page per role, plus the live console. Each sample got a 70-stop Tab walk and a 30-stop Shift+Tab walk at 1440 and 390 px. Each focus stop recorded the outline and box-shadow, whether sticky or fixed UI covered it (elementFromPoint at 3 points), and its size. The sample also covered:
  - target sizes;
  - reflow at 320 px and 720 px (720 px stands in for 200 % zoom);
  - the WCAG 1.4.12 text-spacing bookmarklet CSS;
  - `prefers-reduced-motion: reduce` (`document.getAnimations()`);
  - headings, landmarks and live regions.
- **Follow-up checks:** a second pass on all 50 signed-in pages checked whether `#main-content` exists, checked focus visibility on Tab stops and found what causes 320 px overflow, using bisection and a `position: relative` test.
- **Code review:** `components/` and `app/` for icon-only buttons, onClick on non-buttons, dialogs, live regions, images, motion and the age bands.

**Severity counts:** High 0 · Medium 9 · Low 12.

---

## Medium

### M1. The focus ring is too faint everywhere: about 1.4–1.9:1 against the page (1.4.11 Non-text Contrast, 2.4.7)
- **Where:** `app/globals.css:68`, which is `:focus-visible { outline: 3px solid color-mix(in srgb, var(--role) 40%, transparent); outline-offset: 2px; }`. It applies to every page, every role and every theme.
- **Evidence:** the live Tab walk showed computed outlines such as `color(srgb 0.18 0.38 0.72 / 0.4)` (tutor) and `… 0.75 0.38 0.10 / 0.4` (supervisor). Blending each role colour at 40 % over its background gives:

  | Background | Contrast with the page |
  |---|---|
  | White (Light) | 1.70–1.89:1 |
  | Gray theme `#eceef1` | 1.63–1.83:1 |
  | gray-800 (Dark) | 1.34–1.56:1 |

  The 1.4.11 Understanding document counts focus indicators as visual information needed to identify a component's state, so they need 3:1 against adjacent colours.
- **Why it matters:** this is the only focus cue on almost every control. It is hardest to see in Dark, and for people with low vision.
- **Smallest fix:** use the solid role colour, or `--role-ink`, at 100 % (Light: `#0E7C86` is 4.6:1 on white). In Dark use a light ring, for example `html.dark :focus-visible { outline-color: #93c5fd }`. `focus-visible:ring-role-tutor/40` in `components/tutoring/ConsoleParts.tsx:90` and `TutorConsole.tsx:633` has the same 40 % problem.

### M2. The phone and zoom nav drawer leaves focus behind it, and Escape does not close it (2.4.3 Focus Order, 2.4.11 Focus Not Obscured, 4.1.2)
- **Where:** `components/shell/SideNav.tsx:111-119`, `components/shell/TopBar.tsx:22` and `components/shell/ShellUI.tsx`. Affects every staff role and teen students below 1024 px, which includes a 1280 px desktop at 200 % zoom.
- **Evidence (live, teacher@, 390 px):** I pressed Enter on "Open menu" and focus stayed on "Open menu". The next four Tabs went to "Back to Home", "Help and support", "Notifications" and the search box, all behind the backdrop (`inDrawer=false`). After Escape the drawer was still open. In code:
  - nothing moves focus into the drawer;
  - no Escape handler;
  - no `inert`, no `aria-modal` or dialog role;
  - no return focus;
  - no `aria-expanded` on "Open menu".
- **Why it matters:** keyboard and switch users at zoom cannot get to the navigation in a natural order, and they tab through controls they cannot see.
- **Smallest fix:** render the drawer as a native `<dialog>` with `showModal()`, as `components/curriculum/LessonPlanButton.tsx` already does. That gives focus-in, a focus trap, Escape and focus return. Add `aria-expanded={navOpen}` to "Open menu".

### M3. Many staff pages scroll sideways at 320 px, and some at 390 px (1.4.10 Reflow)
Measured `document.scrollingElement.scrollWidth` at a 320 px viewport (the 390 px value is given where I also measured it):

| Page (role) | 320 px | 390 px | Cause (confirmed) |
|---|---|---|---|
| `/dashboard/supervisor` (centre admin, supervisor, finance home) | 682 | 682 | Two causes. (a) The `sr-only` table in `ChartFrame`. (b) The cards sit in `grid gap-5` with no `grid-cols-1` (`app/dashboard/supervisor/SupervisorAnalyticsView.tsx:429`). The section grows to its table's `min-w-[520px]`, so cards are cut off on a phone (screenshot `sup390.png`). |
| `/dashboard/tutor/sessions` (tutor) | 660 | – | `sr-only` spans in table cells. They are `position:absolute` and their containing block is outside the `overflow-x-auto` wrapper, so they escape it. Giving the wrapper `position:relative` brings the width back to 320. Scrolled right, the page is blank (`sessions320.png`). |
| `/dashboard/tutor/marking` | 596 | – | The same `sr-only` escape, then 413 from the "Not started" `<li>` (`app/dashboard/tutor/marking/page.tsx:164`; grid item without `min-w-0`). |
| `/dashboard/supervisor/assessment-risk` | 1060 | 1060 | `Segmented` filter is `inline-flex` and does not wrap (`components/ui/Segmented.tsx:30`). See `risk390.png`. |
| `/dashboard/supervisor/governance/approvals` | 383 | 390 (OK) | Same `Segmented`. |
| `/dashboard/supervisor/fees` | 760 | – | Vertical revenue `StackedBars`: 12 columns with `gap-3` and no shrinking (`components/charts/StackedBars.tsx:68`). |
| `/dashboard/supervisor/transactions` | 859 | – | Same `sr-only` escape (not bisected; the pattern matches). |
| `/dashboard/supervisor/assessment-analytics` | 539 | 539 | `sr-only`, or cards with no `min-w-0` (not bisected). |
| Tutor Home `/dashboard` | 395 | – | `DivergingBars` axis row is `pl-[132px] pr-[66px]` (`components/charts/DivergingBars.tsx:41`). |
| `/dashboard/assessor/rubrics` | 420 | – | Rubric `<li>` rows. |
| Invoice detail | 379 | – | Line-item table outside a scroll wrapper. |

- **Why it matters:** at zoom or on a phone, staff have to scroll in two directions. On the supervisor home the KPI cards are clipped.
- **Smallest fix:**
  - Add `relative` to the scroll wrapper in `components/templates/DataTable.tsx:13`, and to the seven other `aria-label="Scrollable content"` wrappers that `grep` finds. Also add it to `ChartFrame`'s figure.
  - Add `grid-cols-1` at `SupervisorAnalyticsView.tsx:429`.
  - Add `flex-wrap` to `Segmented`, or wrap it in an `overflow-x-auto` div.
  - Add `min-w-0` to the marking `<li>`.
  - Use `pl-0 pr-0 sm:pl-[132px] sm:pr-[66px]` on the `DivergingBars` axis.

### M4. White 10 px labels on the light chart colours: 2.0–2.2:1 (1.4.3 Contrast Minimum)
- **Where:** `/dashboard/supervisor/assessment-analytics` (axe: 20 nodes in every theme and width) and `/dashboard/supervisor/class-assessment` (1 node). The code is `components/charts/StackedBars.tsx` (inline labels) with `GAP_BUCKETS` from `components/charts/scale.ts:73`.
- **Evidence:** axe `color-contrast` flags `<span class="… text-[10px] text-white" style="background:#8CC3A2">83%</span>` at 2.01:1, and the same on `#E3A26B` at 2.17:1. `SupervisorAnalyticsView` already passes `inlineLabels={false}` for this reason. `AssessmentAnalyticsView.tsx:41` and `class-assessment/page.tsx:85` do not.
- **Smallest fix:** pass `inlineLabels={false}` at both call sites. Better: have `StackedBars` choose ink or white per segment by contrast.

### M5. Focus is hidden under the sticky top bar when tabbing backwards (2.4.11 Focus Not Obscured, Minimum)
- **Where:** the staff `TopBar`, which is `sticky top-0` and 64 px tall (`components/shell/TopBar.tsx:21`). The parent and student headers are 72–120 px and sticky as well. There is no `scroll-padding-top` anywhere in `app/globals.css`.
- **Evidence (live Shift+Tab, 1440 px):** each of these focused elements was entirely under the header, with its bottom edge above the header's 64 px bottom:
  - finance `/dashboard/supervisor/fees`: invoice-form inputs "Line 1 unit price", "quantity" and "description" at y=13, h=44; "INV-202612-011" at y=14;
  - `/admin/users`: "John Teacher" at y=43, h=16;
  - Tutor Home: "Jane Student · Maths & English" at y=0, h=62;
  - supervisor home at 390 px: "Active students" at y=7.
- **Smallest fix:** in `globals.css` set `html { scroll-padding-top: 5rem; }` (8rem where the parent trail row shows), and `scroll-padding-bottom: 5rem` for the young band's bottom rail (`YoungRail` is `sticky bottom-0`).

### M6. The skip link goes nowhere on 13 pages, including the student exercise player and lessons (2.4.1 Bypass Blocks)
- **Where:** `app/layout.tsx:49` links to `#main-content`. These pages render a `<main>` with no id, or no `<main>`:
  - `app/dashboard/student/exercises/[id]/page.tsx:90`
  - `app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx:92`
  - `app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient.tsx:221`
  - `app/dashboard/tutor/suggestions/page.tsx:47`
  - `app/dashboard/tutor/catchups/[id]/page.tsx:38`
  - `app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx:48`
  - `app/admin/assessments/[levelId]/page.tsx:197`
  - `…/lessons/[lessonId]/page.tsx:65` and `…/lessons/new/page.tsx:48`
  - `components/help/HelpRequestDetailPage.tsx:51` and `HelpRequestList.tsx:74`
  - `/dashboard/assessor` and `/dashboard/assessor/promotions`, which have no `<main>` at all (`app/dashboard/assessor/AssessorQueue.tsx:51` uses a `<div>`).
- **Evidence:** live check: `document.getElementById("main-content")` is null and the `main` count is 0 on both assessor pages and 1 on both student exercise pages.
- **Why it matters:** the first Tab stop on every page offers "Skip to content", and on the students' main task pages it does nothing. On the assessor queue there is no main landmark either.
- **Smallest fix:** add `id="main-content"` (with `scroll-mt-20`) to those `<main>` elements, and change `AssessorQueue`'s outer `<div>` to `<main id="main-content">`. To stop it happening again, add an a11y-spec assertion that `#main-content` exists.

### M7. Notification items show focus only by a background change of 1.08–1.13:1 (2.4.7 Focus Visible)
- **Where:** `components/NotificationBell.tsx:40`, the `NotificationItem` button. The same component carries the NOT-10 "Done" label.
- **Evidence:** the classes are `focus:bg-subtle focus:outline-none`. `subtle` (`#F3F1EC`) against an unread row (`#FBFAF7`) is 1.08:1, and against a read row (white) 1.13:1. Dark is `gray-700` on `gray-700/40`. The global ring is removed.
- **Why it matters:** inside the bell panel a keyboard user cannot see which notification is focused.
- **Smallest fix:** remove `focus:outline-none`, so the global ring applies once M1 is fixed. Or use `focus-visible:ring-[3px] focus-visible:ring-inset` with the role colour. The "Done" label itself is fine: icon plus word, not colour alone.

### M8. Young band (5–8): "Help" in the rail is 3.91:1, and the Back pill in Dark is 2.96:1 (1.4.3)
- **Help button:** `components/shell/YoungRail.tsx:76`. White 12–13 px text on `#E5484D` is 3.91:1, flagged by axe on every young page in all 3 themes.
- **Back pill:** `components/shell/Breadcrumbs.tsx:87-95` (`BackPill` young). Under Dark, `text-role-student` (`#0E7C86`) on `dark:bg-gray-800` is 2.96:1. axe flagged it on `/dashboard/student/sessions`, `/homework` and `/gamification`.
- **Why it matters:** these are the youngest users' two main navigation targets.
- **Smallest fix:**
  - Help: change the background to `#C2362B` (5.45:1 with white). It is already the need-help colour.
  - Back pill: add `dark:text-teal-200 dark:border-teal-400`, which the young `ReadAloudButton` already uses.

### M9. The explainer videos have no text alternative or audio description (1.2.3 Audio Description or Media Alternative (A), 1.2.5 Audio Description (AA))
- **Where:** `components/marketing/ExplainerVideos.tsx`, on the public home page.
- **Evidence:** both MP4s (67 s and 89 s) have an audio track. The GD-5 plan (`tasks/archive/guides/GD-5-explainer-videos.md:19`) says "music and sound… captions on, no voiceover". The frame at 20 s has burned-in captions ("How Jane is going: her Year level…"). No `<track>` is served (`EXPLAINER_*_CAPTIONS` is unset), and the page has no transcript.
- **Why it matters:** the burned-in captions are part of the picture. A blind parent hears music only, so all the information in the film is lost.
- **Smallest fix:** add a "Read what the film shows" `<details>` transcript under each video (this meets 1.2.3, and 1.2.5 when it is described as an extended text alternative). Optionally also ship a WebVTT `descriptions` track.

---

## Low

1. **Assessor queue: grey text on the selected row is 4.15:1 (1.4.3).**
   - Where: `app/dashboard/assessor/AssessorQueue.tsx:119` (and the age label at `:110`). `text-ink-3` (`#6B7280`) on the selected row's `#F8EAF2` is 4.15:1. axe flagged it on `/dashboard/assessor` and `/promotions`, Light only.
   - Fix: use `text-ink-2` when `on`.
2. **Young level path `<ol role="meter">` with `<li>` children (1.3.1; axe `listitem`, 6 nodes).**
   - Where: `components/ui/LevelProgress.tsx:26`. The meter role removes the list semantics, so the `<li>`s are orphaned.
   - Fix: put the meter props on a wrapping `<div>` and mark the `<ol>` `aria-hidden="true"`, or use `<div>`/`<span>` for the dots.
3. **Exercise answer letter on an "incorrect" option is white on `#C0601A`, 4.26:1 (1.4.3).**
   - Where: `components/exercises/player/parts.tsx:66`, at 16 px semibold, which is below the large-text threshold. The same colour as text in `DivergingBars` values between −1 and 0 yrs (`components/charts/DivergingBars.tsx:33`) is also 4.26:1. Found in code; none were on screen during the scan.
   - Fix: use `#A04E12`, or the `notice-warning-ink` token.
4. **Bulk placement modal has no focus management (2.4.3, 2.1.1).**
   - Where: `app/dashboard/tutor/assessment/AssessmentGridClient.tsx:149` (tutor-only page).
   - Problem: `role="dialog" aria-modal` but no focus moved in, no trap, no Escape and no focus return.
   - Fix: use `<dialog>.showModal()` as in `LessonPlanButton`.
5. **Account menu: Escape closes it but focus is not returned (2.4.3).**
   - Where: `components/shell/AccountMenu.tsx:102`. If focus was inside the menu, it falls to `<body>`.
   - Fix: on Escape, also call `button.focus()`.
6. **Two controls remove the focus outline with no replacement (2.4.7).**
   - Auto-graded switch: `app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx:912` has `focus:outline-none` and no ring (SUPER_ADMIN page). The required-field `*` there is `text-red-500` (3.76:1) with no text explanation.
   - "Jump to a page" input: `components/shell/PageSearch.tsx:67` shows focus only as the label's 1 px border changing to the role colour. That is visible but weak, and it breaks the house rule "Never remove focus outlines".
7. **Pip's flutter loops forever with no pause control (2.2.2 Pause, Stop, Hide).**
   - Where: `app/globals.css:231-235` and `components/marketing/Pip.tsx`. `getAnimations()` shows `pip-flutter` and `pip-tail` with `iterations=Infinity` on `/`.
   - It is correctly turned off under reduced motion (verified: no running animations with `reducedMotion: reduce`).
   - Fix: run it a fixed number of times (`animation-iteration-count: 3`), or pause it after 5 s.
8. **"Done" `FormMessage` may not be announced (4.1.3 Status Messages; Unconfirmed with real AT).**
   - Where: `components/ui/Banner.tsx:66` renders nothing when empty, then inserts `<p role="status">Saved.</p>` with its text already in it.
   - Insertion with content is announced unreliably by VoiceOver and JAWS. Errors use `role="alert"` and are fine. `SaveBar` already keeps a persistent status wrapper, which is the right pattern.
   - Seven `tone="done"` call sites.
   - Fix: keep an empty `role="status"` element mounted and swap its text.
9. **Read-aloud buttons change their name and set `aria-pressed` at the same time (4.1.2).**
   - Where: `components/exercises/player/ReadAloudButton.tsx:44` and `components/student-home/ReadAloudButton.tsx:38`. A screen reader announces "Stop reading, toggle button, pressed".
   - The student-home copy also never calls `speechSynthesis.cancel()` on unmount, so speech keeps going after navigation (1.4.2 risk for long text).
   - Fix: drop `aria-pressed`, keep the label swap, and add an unmount cleanup like the player's.
10. **Heading levels skip (1.3.1, advisory).**
    - Parent Home goes h1→h3; the assessor queue goes h2→h4 (live structure check).
11. **Small targets: well under the 44 px house rule, but WCAG 2.5.8 is met through its spacing exception.**
    - axe `target-size` found no real failures; the one hit was a stretched card link partly covered by the open bell panel.
    - Below 24 px but passing on spacing: the checkboxes in the fees bulk list (13×13), the assessor list checkboxes (18×18) and the `/contact` radios (16×16).
    - Below 44 px: teen Home "All homework" is 17×20 and "Edit goals" 26×20; text links on staff cards are 15–20 px tall.
    - `ConsoleParts` `BTN` is 32 px tall on desktop and 44 px on touch, through the `pointer:coarse` rule.
    - Fix: give standalone text links `min-h-11 inline-flex items-center`.
12. **Young rail tiles narrow at 320 px (house rule only).**
    - `YoungRail` tiles are `max-w-16 flex-1 min-w-0`. At 320 px six tiles sit next to the account button and the 56 px Help button.
    - The manual check measured no target under 44 px on the young pages, so this is a watch item, not a failure.

---

## What I checked and found fine
- **axe, public pages:** `/`, `/features`, `/features/live-sessions`, `/about`, `/contact`, `/support`, `/docs`, `/docs/tutor`, `/privacy`, `/terms`, `/login` and the 404 page. **0 violations** at 1440 and 390 px, in Light, Gray and Dark.
- **axe, signed-in pages with 0 violations in all 6 combinations (2 widths × 3 themes):**
  - super admin: Home, users, settings, skill map, analytics, enquiries;
  - centre admin: Home, Today in the centre, classes, reports, settings;
  - supervisor: Home, help inbox, approvals, assessment-risk;
  - finance: Home, fees, transactions, invoice detail;
  - tutor (teacher@): Home, **live session console**, **help inbox and a help request detail**, marking, students, a student profile, planner, sessions, profile, the bell panel open;
  - assessor: moderation, rubrics;
  - parent (parent1@): Home with the bell open, sessions, payments, assessment, a session detail;
  - students: student.middle@ (Home, sessions, homework, help, an exercise) and student.teen@ (Home, sessions, homework, goals).
- **Gray theme:** contrast overrides hold everywhere scanned. The only Gray hits are M4 and M8, which fail in every theme.
- **Keyboard:**
  - the skip link is the first Tab stop on every sampled page;
  - no keyboard traps in a 70-stop walk on any sampled page;
  - focus order follows the visual order;
  - native `<dialog>` in `LessonPlanButton` and `GuidedTour` (Escape = Skip; Next has autofocus);
  - `ReportAbsenceButton` traps focus, handles Escape and returns focus;
  - `IdleSignOut` is an alertdialog with a focused "I'm here" button;
  - the bell closes on Escape, returns focus and has `aria-expanded`;
  - "Done" in the bell is an icon plus the word.
- **Accessible authentication (3.3.8):** `/login` has `autocomplete="email"` and `current-password`, paste is not blocked, there is a show-password toggle, and there is no cognitive test. The sign-in error uses `role="alert"`.
- **Redundant entry (3.3.7):** the AssessmentWizard keeps its values across steps. No other multi-step form asks for the same data twice.
- **Dragging movements (2.5.7):** there are no drag interactions anywhere (no `draggable`, `onDrag` or dnd libraries).
- **Consistent help (3.2.6):** staff and teens have "Help and support" in the same top-bar position; parents have Help in the account menu on every page; young and middle students have the Help button in a fixed place in the rail or tabs.
- **Text spacing (1.4.12):** no clipped text on the sampled pages.
- **720 px (stands in for 200 % zoom):** no overflow except fees (776 px, from the M3 chart).
- **Reduced motion:** with `reducedMotion: reduce` no animations run on `/`, Tutor Home, the live console, parent Home or young Home. The `HowItWorks` stepper only moves on a click. `GuidedTour` scrolls with `behavior: auto` under reduced motion.
- **Charts:** `ChartFrame` hides the picture and adds an `sr-only` data table. `AttendanceStrip` has `role="img"` with a label. The tile legends use words.
- **Status messages:** the live console's need counts are in an `aria-live` region, the bell announces new arrivals, list result counts are `role="status"`, and NOT-10 banners are `Banner` (icon plus words, `role="status"` or `"alert"`).
- **Code sweep:**
  - no clickable `<div>`/`<span>` apart from a modal backdrop;
  - no icon-only buttons or links without an accessible name;
  - all images have alt text; decorative ones use `alt=""`;
  - honeypot fields are hidden from people and screen readers;
  - no `user-scalable=no`.
- **Every sampled page:** `lang="en-AU"`, exactly one h1, and labelled nav landmarks.

**Not covered**
- The parent's released session report (`/dashboard/parent/reports/[id]`) is reachable only from a notification link, and parent1's notifications and session pages gave none, so I scanned a session detail page instead. `SessionReportView` was reviewed in code only and looks fine (sectioned, h3s).
- The first-visit tours had already been dismissed for the demo accounts, so `GuidedTour` was reviewed in code only.
- student.teen@ had no exercise link on Home.
- Two pages returned nginx 429 during the first pass and were re-scanned; they are clean. Ordinary browsing at about one page every 20–60 s with Next prefetching can hit 429; that is a matter for the ops or perf area.

---

## Proposed slices (one PR each)

### AUD-wcag-1: Focus you can see and find (M1, M5, M7, Low 6)
- **Changes:** a solid focus colour (≥3:1 in all three themes); `scroll-padding-top` and `scroll-padding-bottom` on `html`; remove `focus:outline-none` from `NotificationItem`, the switch and the `ConsoleParts`/`TutorConsole` `/40` rings.
- **Tests (Playwright, `tests/a11y-focus.spec.ts`):**
  - Neg: Tab to a nav link and compute the outline colour against the page background in Light, Gray and Dark; assert ≥3:1. Fails today.
  - Pos: open the bell, Tab to an item, assert an outline or box-shadow is present.
  - Edge: on finance `/dashboard/supervisor/fees`, Shift+Tab from the footer to "Line 1 unit price"; assert `rect.top >= header.bottom`.

### AUD-wcag-2: Reflow at 320 px (M3)
- **Changes:** `relative` on `DataTable` and every `aria-label="Scrollable content"` wrapper and `ChartFrame`; `grid-cols-1` in `SupervisorAnalyticsView`; `flex-wrap` on `Segmented`; `min-w-0` on the marking `<li>`; responsive `DivergingBars` axis padding; vertical `StackedBars` that shrinks (`min-w-0`, smaller gap under `sm`).
- **Tests:**
  - Neg: for each page in the M3 table, viewport 320 → `scrollWidth <= 320`.
  - Pos: a wide table still scrolls inside its region (`region.scrollWidth > region.clientWidth`).
  - Edge: 12-bucket revenue chart at 320 px, and `Segmented` with 5 options.

### AUD-wcag-3: Phone and zoom nav drawer as a modal dialog (M2, Low 4, Low 5)
- **Changes:** `SideNav` drawer becomes a native `<dialog>`; `aria-expanded` on "Open menu"; `BulkPlaceModal` becomes a `<dialog>`; `AccountMenu` returns focus on Escape.
- **Tests:**
  - Neg: at 390 px, Enter on "Open menu" → `document.activeElement` is inside the drawer; Tab ×20 never leaves it.
  - Pos: Escape closes the drawer and focus returns to "Open menu".
  - Edge: navigating from a drawer link closes it (existing `ShellUI` behaviour) and focus lands on the new page's skip link or `<main>`.

### AUD-wcag-4: Contrast fixes (M4, M8, Low 1, Low 3)
- **Changes:** `inlineLabels={false}` (or ink chosen by contrast); YoungRail Help to `#C2362B`; young `BackPill` dark colours; assessor selected row text; `#C0601A` text to a darker token.
- **Tests:**
  - Neg: add `/dashboard/supervisor/assessment-analytics`, `/dashboard/supervisor/class-assessment`, `/dashboard/assessor`, `/dashboard/assessor/promotions` and the three age-band students (young, middle, teen) to `PAGES` in `tests/a11y.spec.ts` (none are there today).
  - Neg: add a 390 px pass.
  - Pos: a unit test that `StackedBars` never puts white text on a series whose contrast with white is under 4.5.
  - Edge: a 100 % single-segment row.

### AUD-wcag-5: Skip link target on every page (M6, Low 10)
- **Changes:** `id="main-content"` on the 11 `<main>`s; `AssessorQueue` gets `<main>`; fix the heading levels.
- **Tests:**
  - Neg: a crawl spec that visits every role's nav pages plus the exercise and lesson players and asserts `#main-content` exists and is a `MAIN`.
  - Pos: activating the skip link moves focus inside `main`.
  - Edge: a source test with no `<main` without `id="main-content"` under `app/` or `components/`.

### AUD-wcag-6: Media, motion and announcements (M9, Low 7, Low 8, Low 9)
- **Changes:** a transcript `<details>` under each explainer video, plus `EXPLAINER_*_CAPTIONS` set if WebVTT exists; Pip limited to a finite number of iterations; `FormMessage` done gets a persistent live region; ReadAloud `aria-pressed` removed and speech cancelled on unmount.
- **Tests:**
  - Neg: home-page test that each `<video>` has an associated transcript (`aria-describedby` or an adjacent `details`).
  - Pos: after 6 s on `/`, `getAnimations()` has nothing with `Infinity` iterations still running.
  - Edge: `FormMessage` renders an empty `role="status"` container before the message, and the text appears inside the same node.
  - Edge: unmounting the young ReadAloud calls `speechSynthesis.cancel` (vitest with `vi.fn`).

### AUD-wcag-7 (optional): Widen `tests/a11y.spec.ts`
- **Changes:** add a 390 px project; the assessor, finance and age-band students; the live console (`/dashboard/tutor/sessions/[id]/live`); set themes client-side so the spec no longer writes `User.themePreference` (today it updates the DB for each theme).
- **Tests:** Neg, Pos and Edge cases are covered by the slices above.

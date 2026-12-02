# Handoff: AetherLearn signed-in redesign (all roles)

## Overview
This is a redesign of the AetherLearn LMS (`lms` repo, Next.js 16 / React 19 / Tailwind 3 / Prisma 7). It covers the app shell (header, sidebar, breadcrumbs, footer) and ten key screens for students in three age tiers, tutors, a new Assessor role, parents and supervisors. It also includes a plan for every other route. Only the AetherLearn logo carries over from the current UI.

## About the design files
The `.dc.html` files in `designs/` are **design references built in HTML**. They show the intended look and behaviour and are not production code. Recreate them in the existing codebase with its own patterns: Tailwind utility classes, `components/ui/Card.tsx`, `components/list/*`, `lucide-react` icons, server-side data from each `page.tsx`, and `lib/navigation.ts` for breadcrumbs. Open a file in a browser to inspect it. Each file has inline styles, so you can read exact values from the source. The demo data lives in the `class Component` block at the bottom of each file.

## Fidelity
**High fidelity.** Colours, type, spacing, radii and copy are final. Match them using Tailwind tokens (below). Layouts are designed at a 1440 px desktop width. For narrower screens, stack the grids at `lg` and `md` the way the current pages do.

## Process rules (from the repo's CLAUDE.md)
- TDD: write the failing Vitest/Playwright test first. Keep `tests/a11y.spec.ts`, `touch-targets.spec.ts`, `young-band.spec.ts`, `theme*.spec.ts` and `navigation-wayfinding.spec.ts` green.
- Add FeatureTrace markers on every file of a feature chain of 3 or more files.
- Use strict TypeScript and no `any`.
- Do one phase per PR (see "Implementation order").

---

## Design tokens

### Colours
| Token | Hex | Use |
|---|---|---|
| paper | `#FBFAF7` | page background (staff, parent) |
| surface | `#FFFFFF` | cards, sidebar, top bar |
| subtle | `#F3F1EC` | segmented track, avatar fill, chips |
| line | `#E8E4DC` | card borders, dividers |
| line-soft | `#F0ECE4` | row dividers inside cards |
| ink | `#1C2430` | primary text, dark buttons |
| ink-2 | `#4A5260` | secondary text, nav items |
| ink-3 | `#6B7280` | tertiary text (minimum for text) |
| owl-orange | `#F08A24` | young-tier primary, group goal bar |

Role tints (replaces `components/navigation/roleTint.ts`):

| Role | bar / dot | pill / active-nav bg | pill ink |
|---|---|---|---|
| STUDENT | `#0E7C86` | `#E1F2F1` | `#0E6E78` |
| TEACHER (Tutor) | `#2F62B8` | `#EAF0FA` | `#1E4A94` |
| ASSESSOR (new) | `#A23B7A` | `#F8EAF2` | `#8E3168` |
| PARENT | `#5B4FC4` | `#EEECFA` | `#3A3190` |
| CENTER_SUPERVISOR | `#C0601A` | `#FBEFE5` | `#7E3D12` |
| FINANCE_ADMIN | `#2E7D4F` | `#E9F5EE` | `#1F5C39` |
| CENTER_ADMIN | `#B8433A` | `#FBEAE8` | `#8A2F28` |
| SUPER_ADMIN | keep purple; suggest `#6E4FB0` / `#F1ECFA` / `#4E3590` | | |

The existing `primary #0D7377` in tailwind.config.ts is close to the student teal. You can keep it and set the student tint to it.

Need states (`lib/tutoring/console.ts` NEED_LABEL):

| State | Label | solid | tint bg | tile border |
|---|---|---|---|---|
| help | Needs help | `#C2362B` | `#FDECEA` | `#C2362B` |
| idle | Idle | `#C0601A` | `#FDF1E6` | `#E3A26B` |
| stuck | Stuck | `#A87A0B` (chip uses `#C9970F` bar) | `#FCF5DD` | `#E2C35E` |
| on_track | On track | `#2E7D4F` | `#FFFFFF` (tile) / `#E9F5EE` | `#CFE6D8` |
| done | Done | `#8A9099` | `#F5F4F1` | `#E3E1DC` |

Chart series: level gap uses behind 2+ `#C2362B`, behind 1–2 `#E3A26B`, within 1 `#8CC3A2`, ahead `#2E7D4F`. Over-capacity seats and bars use `#E3A26B`. Outstanding fees are hatched `#E3A26B`/`#F6DEC7`. Subject chips: Maths `#E9F5EE`/`#2E7D4F`, English `#EAF0FA`/`#2F62B8`, Reading `#FCF5DD`/`#8A6408`, Writing `#F8EAF2`/`#A23B7A`.

Age-tier page backgrounds: Tier 1 `#FFF6E5` (cards use the borders `#F3E4C6`), Tier 2 `#F6F8F7` (line `#E2E8E6`), Tier 3 student `#F7F7F5` with a dark sidebar `#1A1F27` (active item `#2A313C`, text `#C9CED6`).

### Typography
- **Lexend** (already loaded as `--font-lexend`) for all UI and headings. Weights 400/500/600 (700 only in Tier 1).
- **Atkinson Hyperlegible** (already loaded as `--font-atkinson`) for anything a student reads: questions, feedback, tutor notes, help messages.
- **JetBrains Mono** (add to `app/fonts.ts`) for times, counts, axis labels and uppercase eyebrows, at 11–13 px.
- Staff scale: H1 30/600, letter-spacing −0.02em. Section title 16/600. Body 14. Meta 13/12. Big stat number 34/600 (KPI strip 26).
- Tier 2: H1 34/600, card title 20/600, body 17 Atkinson.
- Tier 1: H1 48/700, card title 28/600, body 24 Atkinson, primary button 28/700.

### Spacing, radii, shadows
- 4 px grid. Page padding is 28 px top and 32 px sides for staff, 32/40 for student and parent, 36/48 for Tier 1. Card padding is 20–22 px. Grid gaps are 16–24 px.
- Radii: inputs and small buttons 8–10, cards 14–16, student cards 20, Tier 1 cards 26–32, pills 999.
- Shadows: cards have none, only a border. Popovers use `0 12px 32px rgba(0,0,0,.12)`. Tier 1 "pressable" elements use `0 6–8px 0 <darker tint>` instead of hover lift. Don't use translate or scale on hover (the existing UX rule).

### Suggested Tailwind extension
```ts
colors: {
  paper: '#FBFAF7', surface: '#FFFFFF', subtle: '#F3F1EC', line: { DEFAULT: '#E8E4DC', soft: '#F0ECE4' },
  ink: { DEFAULT: '#1C2430', 2: '#4A5260', 3: '#6B7280' },
  owl: '#F08A24',
  role: { student: '#0E7C86', tutor: '#2F62B8', assessor: '#A23B7A', parent: '#5B4FC4', supervisor: '#C0601A', finance: '#2E7D4F', admin: '#B8433A' },
  need: { help: '#C2362B', idle: '#C0601A', stuck: '#A87A0B', ok: '#2E7D4F', done: '#8A9099' },
},
fontFamily: { mono: ['var(--font-jetbrains)', 'monospace'], read: ['var(--font-atkinson)', 'sans-serif'] },
borderRadius: { card: '16px', 'card-student': '20px', 'card-young': '32px' },
```

---

## App shell (designs/App Shell - Header, Footer, Breadcrumbs.dc.html)

**Staff and Tier 3 student: sidebar + top bar** (replaces Header.tsx's top row and role bar)
- Sidebar is 232 px wide, white, with a 1 px right border in `line` and 20/12 padding. Logo `/aetherlearn-header-logo.png` is 38 px high. Under it, an 8 px role dot and "Role · Centre name" at 12 px ink-2 (Super Admin has no centre).
- Nav items are 40 px high, 10/12 padding, 10 radius, 14 px, with an 18 px lucide icon and a 12 px gap. The active item uses the role pill bg, role ink text and weight 600. Counts are right-aligned at 12 px ink-3. A LIVE badge is red `#C2362B` with white 11 px text. Item titles come from `dashboardActions` (same words as today).
- The account button is pinned to the bottom (34 px avatar, name 13/600, role 12). It opens a 260 px popover with My profile, Settings, Theme (Light/Gray/Dark segmented), Reading & accessibility, and Sign out (`#B3261E`).
- Top bar is 64 px, white, with a bottom border. In order: back pill, breadcrumb trail (flex 1), search field (240 px, "/" shortcut), help button, notification bell (38 px square, red 8 px dot).
- **Back pill**: 36 px high, radius 18, role pill bg and ink, 13/600, chevron-left 16. Label is `backFor(crumbs).label`.
- **Breadcrumbs**: from `crumbsFor()` unchanged. Home gets a home icon. Separators are chevron-right 14 in `#B8BCC4`. Middle crumbs are links (13 px ink-2, max 200 px with ellipsis). The last crumb is ink, 600, `aria-current="page"`, and not a link. With 5 or more crumbs, the middle ones collapse into a "…" menu. On a role's Home, hide both the pill and the trail.
- **App footer** is 48 px, white, top border, 12 px ink-2, and sits under the content column only. Copy is kept word for word from `Footer variant="app"`.

**Tier 2 student (9–13)**: 76 px white top bar with the logo and tabs (44 px high, 12 radius, icon + text, active `#E1F2F1`/`#0E6E78`/600), plus "Ask for help" (red outline pill) and the avatar. The trail row shows only the back pill and current page title. The footer reads "Your tutor and parent can see your progress."

**Tier 1 student (5–8)**: 124 px icon rail with the favicon owl at 64 px and 84 px tiles (radius 26, icon 34, one-word label 13/600). Home is solid teal; the others are pastel. The Help button is round, 84 px, `#E5484D`, with a `0 6px 0 #B9343A` offset. There are no breadcrumbs; sub-pages show one 56–72 px "Back" pill. There's no footer.

**Parent**: 72 px top nav (logo, 6 text tabs, a child-switcher pill and avatar) plus a 48 px trail row. Same app footer.

**Public site**: 76 px header on paper (logo 42 px, text nav, "Sign in", dark pill CTA). The dark footer `#17202A` has the white-chip logo and the same SITE_COLUMNS and copy as today.

Choosing the shell: `role` from the session, plus for students the band from `lib/student-band.ts` / `lib/design/age-tiers.ts` (`tier1`/`tier2`/`tier3`). Set `data-tier` and `data-band` on `<html>` so the existing CSS hooks keep working.

---

## Screens

Each entry gives the design file, the target route, and what's needed. Read exact values from the design file.

### 1. Tutor · My Day (`Tutor My Day.dc.html` → `/dashboard/tutor/my-day`)
- Header: mono eyebrow date, "Good afternoon, {first name}", search, bell.
- Four stat tiles (16 radius, 18/20 padding): Sessions today, Help requests (tinted red `#FDECEA` / border `#F4C7C2` / text `#9B2A20`), To mark (delta in `#B45309` when past 48 h), Need attention. Data comes from `getTutorMyDayData().stats`.
- Row 2 (1.35 : 1 grid). On the left, Today's sessions: rows with mono time, title, status chip, mode (In room / Hybrid / Online), and a **SeatBar** with 6×12 px ticks (`#2F62B8`, from the 7th on `#E3A26B`), plus a CTA. The live session row is tinted `#F5F8FD` with border `#C9D8F0` and has a solid "Open console". On the right, Help requests sorted by longest wait, and Lessons to mark from `/api/v1/lesson-marking-queue` with a subject chip and age (amber when 1 day or more).
- Row 3: **Level vs age** diverging bar chart (assessment age minus actual age, ±2 yrs, centre line `#9AA0A8`, red at ≤ −1, orange below 0, green at 0 or more). **Students per session** bars for the week with a dashed green line at 6.
- Keep the 60 s refresh.

### 2. Tutor · Live console (`Tutor Live Console.dc.html` → `/dashboard/tutor/sessions/[id]/live`)
- Header: LIVE chip with elapsed minutes, mono time and location, title 22/600, a segmented view switch **All students | In room / Online**, Paper labels, End session (ink button).
- Banner (amber `#FCF5DD`, text `#6B4E05`) when there are more than 6 students. Use `GROUP_SIZE_WARNING_TEXT`. The link reads "Request co-tutor".
- **Needs you now**: rows for help, idle and stuck tiles, sorted by NEED_RANK then wait. Columns: avatar + name + location (In room · Seat n / Online · Camera on|off), state · wait, message (quoted when it's a help message), and one action ("Go to seat" or "Join video").
- **Room at a glance**: a stacked 10 px bar of state counts, a legend grid, and in-room, online and average-wait counts.
- **Tiles**: 5 columns (3 when the focus panel is open), 14 radius, 2 px border in state colours. Each tile has avatar, name, location, state chip, plan item kind (Computer / With you / Written, from the `KIND` map), item title in Atkinson, plan-progress dots (done `#2E7D4F`, not done `#E3E1DC`), and "Xm on item / visit Ym ago". The selected tile gets a `0 0 0 3px #2F62B8` ring.
- **Split view**: two groups, "In the room" and "Online", 4 columns each. This needs presence/location on `ConsoleTile` (PresenceReporter already exists).
- **Focus panel** (380 px, sticky): header with close, state reason, actions (On my way / Join video / Resolved, which map to `helpActions`), Today's plan checklist (current item tinted `#EAF0FA`), **Recognise effort** chips (Kept trying / Great strategy / Checked own work, which post a tutor star), and a private note textarea (POST `/api/v1/tutor-notes`, visibility INTERNAL).
- Keep the 15 s refresh and POST visits when a tile is opened.

### 3. Assessor · Marking queue (`Assessor Marking Queue.dc.html` → new `/dashboard/assessor`)
- Header KPIs: waiting, past 48 h SLA (amber), median turnaround, marked this week.
- Three panes: 340 px list | preview | 380 px rubric.
- List: filter pills (All / Paper / Online / Tests with counts), rows showing name, mono age (amber at 2 days or more), task, type chip and tutor. The selected row is `#F8EAF2`.
- Preview: title and meta, page pager, scanned-paper image area (existing `PaperUpload` / `PaperMarkForm` data), and an upload source note.
- Rubric: 0–4 segmented buttons for each criterion (selected `#A23B7A`), running total "x / 16", feedback prompt chips (+ What went well / + Next step / + Strategy to try), a textarea in Atkinson, helper text "Describe the work and the next step. Parents see this too.", a "Send to moderation" checkbox, and Save draft / **Release & next**.
- Backend: an ASSESSOR role, a queue endpoint, rubric storage and a moderation flag.

### 4. Supervisor · Analytics (`Supervisor Analytics.dc.html` → `/dashboard/supervisor`)
- Period segmented control (Week / Term / Year) and Export report.
- KPI strip of 6: Active students, Attendance, Avg group size, Lessons mastered, Revenue (month), Outstanding. Each has a delta line in green `#2E7D4F` or amber `#B45309` with a trend icon.
- Charts: **Student progress vs level** (100 % stacked bar for each year group, four gap buckets) and **Revenue & outstanding fees** (monthly collected `#C0601A` with hatched outstanding stacked on top, values in AUD thousands, and an "N overdue invoices" link).
- **Tutor utilisation** table: name, avg group-size bar on a 0–10 scale with a 2 px ink marker at 6 (bars over 6 in `#E3A26B`), sessions, hours, and to mark (amber at 10 or more).
- **Marking backlog** bars by age bucket (<24 h, 24–48 h, 2–5 d, >5 d), plus a banner for items past SLA with "Reassign".
- **At-risk students** table: severity dot, name, year, reason chips, 8-week attendance mini bars (attended `#8CC3A2` at full height, missed `#C2362B` at 30 %), tutor, and "Plan follow-up". Use `/dashboard/supervisor/assessment-risk` data.

### 5. Parent dashboard (`Parent Dashboard.dc.html` → `/dashboard/parent`)
- Child switcher pills (60 px, avatar 42; the selected one has a `#5B4FC4` border and `#F8F7FD` fill).
- "How {child} is going": two subject cards (level, "expected for Year n", LevelProgress, next step, and a tag: On track / Extra support / Ahead), plus a level-vs-age-expected line chart across terms.
- Recent sessions: the date, the mode, and a shared tutor note in Atkinson (only notes with parent visibility).
- Right column: Next session (solid indigo card, with Report absence and Switch to online), Tutor recognition, This term (attendance and homework, with a catch-up banner when one exists), and Payments (amount due, due date in amber, Pay now).
- Parents never see XP totals or ranks.

### 6–8. Student home by tier
- **Ages 5–8** (`Student Home - Young (5-8).dc.html`): "Hi {name}!" at 48/700, a "Read to me" pill, and three huge step cards (done / now / on paper). The "now" card has a 4 px `#F08A24` border, an 8 px offset shadow `#F2C08C` and an 80 px Start button. Below that are the reading path (8 stepping stones; the current one is 72 px with an orange ring) and My stars (a star count plus the latest tutor praise). No numbers other than the star count. Set `data-primary` on Start.
- **Ages 9–13** (`Student Home - Middle (9-13).dc.html`): today's plan steps (status dot, Atkinson title, kind and minutes; the current step has a teal border), a 60 px Continue button, Homework rows, a teal level card (segmented lessons), From your tutor, Our group goal (orange bar), and Weekly run (6 weeks; repaired weeks show "Fixed" on `#FFF1E0`).
- **Ages 14+** (`Student Home - Teen (14+).dc.html`): dark sidebar, three summary cards (next session with Join, due this week, upcoming assessment), a Subjects table (level progress, level, vs-year delta), a level line chart against the Year-expected dashed line, Homework checklist, My goals and Private feedback (lock icon). The sidebar's privacy note links to "See what's shared".

### 9. Lesson player (`Student Lesson Player.dc.html` → `/dashboard/student/exercises/[id]` and level lessons)
- Header: Save & exit, the lesson path and an 8-segment item progress bar, Read aloud, Ask for help.
- Question card (24 radius, 40/48 padding): mono "QUESTION n OF 8", question at 34 px Atkinson, an interactive visual, and four 88 px answer options.
- States: unselected; selected (teal border, `#F0F9F8`); after Check, correct (green `#2E7D4F`/`#E9F5EE` with a check) or incorrect (orange `#C0601A`/`#FDF1E6` with an x). The feedback panel explains *why* in terms of the task and suggests a strategy. It never comments on the child. The primary button reads Check (disabled grey until an answer is picked) and becomes Next question after a correct answer. A wrong answer allows a retry.
- Side panel: Today's goals (micro-goals with a "4 right so far" message), Tools (scratch pad, fraction strips), and a break prompt after about 20 min.
- Never send answer keys to the client. Use `publicQuestions()` and grade with `gradeAnswers()`.

### 10. Student awards (`Student Awards.dc.html` → `/dashboard/student/gamification` + `/awards`)
- Copy: "You earn points by mastering lessons and reaching goals, not by doing more questions."
- Level cards for each subject, plus a dark Mastery points card listing the earning rules (+50 lesson mastered, +150 goal reached, +200 promotion test passed).
- Badges: a 3-column grid of 9. Earned badges have a gold disc `#FFF1C9` with icon `#8A5A00`. Locked badges are grey and show the criteria.
- Certificates (placeholders for artwork), Stars from tutors (reason, who and when, specific text), and Prize shelf (photo slot, cost, Choose / Need N / "Waiting for desk" for PENDING), using `AwardRedemption.status`.
- Hide the whole page when the centre's rewards switch is off (`lib/gamification-settings.ts`).

---

## Interactions and states (global)
- Hover on links and nav: text goes to ink, or role-ink underline for inline links. Cards: border `#D9D4CA`. Buttons: darken 8 %.
- Focus: a 3 px ring in the role colour at 40 % with a 2 px offset. Never remove focus outlines.
- Touch: 44 px minimum (already enforced in globals.css). Tier 1 primary is 64 px or more via `[data-band="young"] [data-primary]`.
- Loading: skeleton blocks in `#F3F1EC` at the final sizes. No spinners inside cards.
- Empty states: one sentence plus one action, using `components/list/EmptyState`.
- Motion: 150 ms ease-out for colour and border changes. Celebrations only in Tier 1–2 and only on mastery, and none in calm mode.

## Assets
- `assets/aetherlearn-header-logo.png` and `assets/aetherlearn-favicon.png` are copied from `lms/public/`. Use the existing files in the repo.
- Icons come from Lucide (the repo already uses `lucide-react`). The HTML uses `lucide-static@0.300.0` through `icons.js` for preview only.
- Striped placeholders (avatars, lesson pictures, certificates, prize photos, scanned paper) need real artwork or user uploads.

## Implementation order
1. Tokens: tailwind.config.ts, fonts.ts, globals.css.
2. Shell: AppShell, SideNav, TopBar, Wayfinding restyle, roleTint, Footer variants.
3. Primitives: Card/StatTile restyle; PageHeader, Segmented, Banner, LevelProgress, SeatBar, NeedChip; charts in `components/charts/*` as plain SVG/flex with no new dependency.
4. The 10 designed screens on their routes.
5. ASSESSOR role (Prisma enum and migration, rbac, navigation, queue API).
6. Rewards changes per `docs/research/gamification-young-learners.md` §3.
7. Remaining pages. See `designs/Design Guidelines & Page Plan.dc.html` §5 for every route's template (A–H) and notes.

## Files
- `designs/AetherLearn Redesign.dc.html`: index of all screens
- `designs/Design Guidelines & Page Plan.dc.html`: principles, tokens, 8 page templates, component list, every route with its template and wave, and the phase plan
- `designs/App Shell - Header, Footer, Breadcrumbs.dc.html`: shell spec (staff, three student tiers, parent, public, role tints)
- `designs/Tutor My Day.dc.html`, `Tutor Live Console.dc.html`, `Assessor Marking Queue.dc.html`, `Supervisor Analytics.dc.html`, `Parent Dashboard.dc.html`
- `designs/Student Home - Young (5-8).dc.html`, `Student Home - Middle (9-13).dc.html`, `Student Home - Teen (14+).dc.html`, `Student Lesson Player.dc.html`, `Student Awards.dc.html`
- `designs/icons.js`, `designs/assets/*`, `designs/support.js` (preview runtime only)

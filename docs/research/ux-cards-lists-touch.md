# Cards, lists, help requests and touch: audit and recommendations

Date: 2026-12-01. Branch `docs/ux-research` (from `master` at 818717d / ac83808).
Slices: `tasks/archive/ux/README.md`.

The owner asked for:
- cards that are clickable and do something;
- search, ascending/descending sort and filters on every list;
- help cards that open the actual help request, with its actions;
- a touch-first experience for students, tutors and staff on shared tablets and touch PCs.

All paths below are relative to the repo root, and line numbers are against this branch. "Card" means any bordered or shadowed box: stat tile, KPI tile or list-item card.

---

## 1. Summary of findings

| Area | Finding |
|---|---|
| Cards | Only the action-card grid (`ClickableCard` via `ActionCardsSection`) and a handful of KPI tiles are links. **About 65 card or tile blocks look clickable but do nothing**, for example `hover:shadow` on static boxes. The parent dashboard has **no links at all**. |
| Card component | `components/ClickableCard.tsx:33-48` wraps the whole card in `<a>`/`<button>`, so screen readers read everything as one link name. It also uses `hover:-translate-y-1` and `group-hover:scale-110`, which are hover-only motion. It is used in only 2 places. |
| Dead or blocked actions | 7 buttons have no handler, 2 rendered controls do nothing, and 4 dashboard cards or links send a role to a page that redirects them back to `/dashboard`. 6 unused components are still in the tree. |
| Lists | About 80 record lists audited. **None has sort UI. 3 have text search, and none of those is in the URL.** 4 have URL-synced filters (tickets, audit log, approvals, invoices). **1 paginates** (audit log). Many cut off silently at `take: 20/50/100/200`, and some have no cap at all. |
| Help requests | There is **no help-request detail page for any role**. The My Day help card is not clickable. The live console offers only "Mark helped". Nobody can acknowledge, mark in progress or reply from the UI, although `PATCH /api/v1/help-requests/[id]` supports all of these. Students cannot cancel a request, and cancelled requests are listed as "Open". No notification is sent on create. |
| Touch | Student workspace buttons are good (`min-h-12`). Elsewhere `text-xs px-2 py-1` buttons are common in exactly the places used live (plan editor, attendance status, my-day rows). Some information is reachable only through `title=` tooltips, and there is a `div onClick` tile. |
| Tests | `tests/a11y.spec.ts` already runs axe with `wcag22aa` (which includes `target-size`, 24px) over 20 pages in 3 themes. Nothing checks the 44px house target or tablet viewports. |

---

## 2. Audit

### 2.1 Shared components

| Component | Status |
|---|---|
| `components/ClickableCard.tsx` | Whole card is one `<Link>`, so the link name is the entire card text. Hover lift and scale (:34, :44). Badge is `text-xs`. Used by `ActionCardsSection.tsx:33` and `app/about/page.tsx`. |
| `components/dashboard/ActionCardsSection.tsx` | Grid of action cards with `key={index}`. Fine otherwise. |
| `components/dashboard/config/dashboardActions.ts` | Every href exists. Role mismatches are listed in §2.6. |
| `lib/navigation.ts` | Breadcrumb labels. `/dashboard/student/help` exists (:78), but there are no `[id]` crumbs for help. |
| `components/tickets/TicketListPage.tsx` | **The best existing list model**: a server component with `<form method="get">`, whitelisted `searchParams` through `pick()` (:15), and a "Clear" link. No search, sort or pagination. |
| `app/dashboard/supervisor/governance/audit/page.tsx` | The only paginated list (50 per page). `pageHref` keeps the filters when paging. |
| `components/tutoring/TutorConsole.tsx` | The student tile is a real `<button aria-pressed>` (:147), and the focus panel is URL-synced with `?focus=`. This is a good live-console model. |
| **Unused, safe to delete** | `components/dashboard/tutor/session/{HelpRequestPanel,StudentGridView,StudentDetailSidebar,SessionActionBar}.tsx`, `app/dashboard/tutor/history/SessionHistoryClient.tsx`, `app/dashboard/tutor/content-library/ContentLibraryClient.tsx` (the page imports the `components/` copy). `StudentGridView` nests `<button>` inside `<button>` (:74, :135). |

### 2.2 Student

**Cards with no action**

| file:line | Card | Should go to |
|---|---|---|
| `app/dashboard/student/StudentDashboardClient.tsx:136` | Reading Age tile (the other 5 KPI tiles in the row are links) | `/dashboard/student/assessment` |
| `StudentDashboardClient.tsx:203-245` | 5 academic-age tiles | `/dashboard/student/assessment` |
| `StudentDashboardClient.tsx:262` | Upcoming session: `hover:shadow`, but only the title and Join are links | stretched title link → `/dashboard/student/session/[id]` |
| `StudentDashboardClient.tsx:359-377` | Enrolled / Completed / Avg % | course list anchor |
| `StudentDashboardClient.tsx:399` | Course card with two links to the same place | one stretched link |
| `StudentDashboardClient.tsx:446` | Badge tile (prints `iconUrl` as text) | `/dashboard/student/gamification` |
| `app/dashboard/student/gamification/page.tsx:73-97,157,204` | KPI, badge and achievement tiles | `/dashboard/student/awards` (XP) |
| `app/dashboard/student/achievements/AchievementsClient.tsx:166` | Tier tile with `hover:-translate-y-1` but no action | static, so remove the hover |
| `app/dashboard/student/goals/GoalsClient.tsx:137-157,260,319` | Goal stats and goal cards (`hover:shadow-xl`) | stats act as filters. Goals have no edit or achieve action |
| `app/dashboard/student/awards/AwardsRedemptionClient.tsx:306` | Redemption card with `hover:shadow` | static |
| `app/dashboard/student/sessions/page.tsx:214` | Past session card. Its actions div at :247 is empty | `/dashboard/student/session/[id]` |
| `app/dashboard/student/help/StudentHelpClient.tsx:169,209` | Help-request cards | **detail page, which does not exist** (UX-3) |
| `app/dashboard/tutor/students/[studentId]/assessment/StudentAssessmentClient.tsx:245` (rendered for students) | Lesson rows | `/dashboard/student/assessment/[placementId]/lesson/[lessonId]`. This route is otherwise unreachable |

**Lists.** All lists are server Prisma queries. None has search, sort or pagination.

| file:line | Records | Cap | Order | Filter |
|---|---|---|---|---|
| `student/page.tsx:62` | upcoming sessions | 5 | startTime asc | – |
| `student/page.tsx:103` | pending lessons | 10 | lesson order | – (the "+N more" text at SDC:338 can never show) |
| `student/sessions/page.tsx:24,51` | upcoming / past sessions | none / 20 | asc / desc | – |
| `student/homework/page.tsx:20` | homework | none | dueDate asc | status (client state) |
| `student/awards/page.tsx:27,38` | awards / redemptions | none | – | type, status (client) |
| `student/achievements/page.tsx:35` | badges | none | – | category (client) |
| `student/goals/page.tsx:20` | goals | none | achieved, target date | split active / achieved |
| `student/catchups/page.tsx:20` | catch-ups | none | dueDate asc | – |
| `student/help/page.tsx:12` | help requests | 20 | createdAt desc | split open / resolved |
| `student/gamification/page.tsx:23,32,37` | achievements / XP / badges | 10 / 20 / none | desc | – |

### 2.3 Tutor (TEACHER)

**Cards with no action**

| file:line | Card | Should go to |
|---|---|---|
| `app/dashboard/tutor/_home/MyDayClient.tsx:101-131` | 4 stat tiles: Sessions today, **Help requests**, Pending marking, Need attention | sessions, **help inbox**, marking, students |
| `MyDayClient.tsx:288` | **Help request card** (typed `any`) | **help detail (does not exist)** |
| `MyDayClient.tsx:144/199` | Submitted-lesson rows: `text-xs px-3 py-1.5` links, all to `/marking` | the specific item |
| `MyDayClient.tsx:365` | Homework cards, all to `/marking` | `/dashboard/tutor/homework/[id]` |
| `app/dashboard/tutor/TutorDashboardClient.tsx:137` | Avg progress KPI | `/dashboard/tutor/students` |
| `TutorDashboardClient.tsx:290` | Not-started chips | `/dashboard/tutor/students/[id]` |
| `TutorDashboardClient.tsx:321` | Upcoming session card (Join only) | `/dashboard/tutor/sessions/[id]` |
| `app/dashboard/tutor/marking/page.tsx:238-274` | 4 KPI tiles | in-page section anchors |
| `app/dashboard/tutor/sessions/page.tsx:111,224` | Session cards (body not linked) | stretched link |
| `app/dashboard/tutor/students/page.tsx:134` | Student card with `hover:border-blue` (only "View" is a link) | stretched link → `/dashboard/tutor/students/[id]` |
| `app/dashboard/tutor/history/page.tsx:106` | Student chips | student profile |
| `app/dashboard/tutor/sessions/[id]/page.tsx:286-306,331` | Stat tiles, attendance rows | attendance page, student profile |
| `app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:517-539` | 4 stat tiles | switch to the matching tab |
| `app/dashboard/tutor/assessment/AssessmentGridClient.tsx:532-542` | Total / ready / below tiles | set the existing filter (:609) |
| `app/dashboard/tutor/catchups/page.tsx:65-75` | Pending / overdue / completed | filter the table (needs UX-2) |

**Dead controls**

| file:line | Problem |
|---|---|
| `app/dashboard/tutor/resources/assessments/page.tsx:60,76,86,90` | `<button>` with no handler, `text-xs` |
| `components/dashboard/tutor/ContentLibraryClient.tsx:180,184` | Preview and Assign with no handler |
| `app/dashboard/tutor/resources/templates/page.tsx:34,42` | "New" has no handler; the planner ignores `?templateId=` |
| `components/dashboard/tutor/planner/CalendarView.tsx:141` | "Month" toggle renders nothing different |

**Touch and pointer problems in live-teaching screens**

| file:line | Problem |
|---|---|
| `components/tutoring/PlanEditor.tsx:34` | move / done / skip are `px-2 py-1 text-xs` (about 24px high) |
| `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx:334` | status buttons `px-3 py-1 text-xs` |
| `components/session/MultiStudentSessionPage.tsx:177` | `div onClick` tile (no role, no keyboard) with nested buttons (:228-297, `text-xs`) |
| `components/video/MultiStudentVideoGrid.tsx:243,263` | camera and mic state only in `title=`; no `aria-label`/`aria-pressed` |
| `app/dashboard/tutor/students/[studentId]/assessment/report/AssessmentReportClient.tsx:160` | `text-[9px]` cells whose information is only in `title=` |
| `AssessmentGridClient.tsx:694,721` | 16px checkbox, `text-xs` profile link |

**Lists.** All are server-side except My Day (client fetch). Search exists only in the content library and the assessment grid, both as client state. Sort UI: none.

| file:line | Records | Cap | Order |
|---|---|---|---|
| `tutor/sessions/page.tsx:108,216` | upcoming / past sessions | none / 20 | asc / desc |
| `tutor/history/page.tsx:63` | past sessions | 50, no paging | desc |
| `tutor/students/page.tsx:131` | students | none | enrolledAt desc |
| `tutor/marking/page.tsx:296,330,423,475` + `LessonMarkingQueue.tsx:197` | marking queues | 50 / none | oldest first |
| `tutor/catchups/page.tsx:97` | catch-ups | none | dueDate asc |
| `tutor/content-library/page.tsx:38` | exercises | **no take, no orderBy** | – |
| `AssessmentGridClient.tsx:682` | student × subject | none | name asc. Client filters: subject, band, ready |
| `StudentProfileClient.tsx:694,1169,1276-1399` | assessments, notes, activity | 20–50, then sliced | desc |
| `MyDayClient.tsx:163-421` | 5 lists | 5–10 | set by the API |
| `TutorConsole.tsx:145` | live tiles | – | `sortByNeed` (good: the order is the point) |

### 2.4 Parent

`app/dashboard/parent/ParentDashboardClient.tsx` **contains no `<Link>`**. Every tile and card is static:
- today and upcoming sessions (:183, :385);
- KPIs (:243-271);
- academic ages (:290-322);
- homework, activity, XP and badges (:442-584).

Parents can reach assessment, payments, permissions and tickets only from the header.

Other problems:
- `ParentAssessmentClient.tsx:165`: the lesson chip shows its status only in a hover tooltip below the `sm` breakpoint (`hidden sm:inline`). On a phone the status is therefore hover-only.
- `ParentAssessmentClient.tsx:353`: the toggle is `text-xs`, has no padding and no `aria-expanded`.
- `parent/page.tsx:64`: the section is headed "Next 7 days", but the query has no 7-day bound.
- `parent/payments/page.tsx:15`: invoices have no cap and no filter.

### 2.5 Supervisor, centre admin, finance and super admin

| file:line | Card or list | Problem |
|---|---|---|
| `app/dashboard/supervisor/SupervisorDashboardClient.tsx:34-64` | Stat links | **Outstanding** and **Paid** go to `/fees` and `/transactions`, which redirect CENTER_SUPERVISOR (no finance permission, `lib/rbac.ts:146-182`). Students and Tutors go to `/admin/users`, which redirects FINANCE_ADMIN. |
| `SupervisorDashboardClient.tsx:74-86` | Unplaced students | Rows are not linked. Should go to `/dashboard/tutor/students/[id]/assessment` |
| `SupervisorDashboardClient.tsx:46` | Transactions badge | Passes `pendingRefunds` as "pending transactions" |
| `supervisor/page.tsx:221` | Tutor stats | No cap, no empty state |
| `app/dashboard/AdminDashboardClient.tsx:69-99` | 4 KPI tiles | Not linked. Should go to `/admin/courses`, `/admin/analytics` and `/admin/users` |
| `app/dashboard/supervisor/assessment-kpis/AssessmentKPIClient.tsx:174-232` | 6 KPI tiles | Not linked. Risk-type tiles should go to `/assessment-risk` |
| `app/dashboard/supervisor/assessment-risk/AssessmentRiskClient.tsx:223-241` | Count tiles | Should set the filter tabs at :255 |
| `AssessmentRiskClient.tsx:360` | "Send reminder" | **Shows a toast and sends nothing** |
| `app/dashboard/supervisor/governance/approvals/page.tsx:229` | Approval card | `resourceId` is plain text. Should link to the invoice |
| Lists | fees (`take 200`), transactions (200 + 200), `admin/users` (**no cap**), `admin/courses`, `admin/classes`, login logs (100) | No search, sort or paging. Only `audit` pages through results. Only fees, approvals, audit and tickets put their filters in the URL. |

### 2.6 Navigation dead ends

| Where | Problem |
|---|---|
| `dashboardActions.ts:552`, `:584` (and the header shortcut at `:772`) | CENTER_SUPERVISOR cards for "Admin Login Logs" and "Classes" redirect, because those pages allow SUPER_ADMIN and CENTER_ADMIN only |
| `dashboardActions.ts:575` | CENTER_SUPERVISOR "Transactions" redirects |
| `dashboardActions.ts` | FINANCE_ADMIN has no Tickets card, although the page allows them. SUPER_ADMIN has no assessment-analytics, KPI or class-assessment cards. No role has a card for `/assessment-risk`. |
| Supervisor attendance rows | Link to `/dashboard/tutor/sessions/[id]`, which is TEACHER-only and owner-only |
| `lib/notifications.ts:55`, `:83`, `:103` | HELP_REQUEST and SESSION_STARTING links go to TEACHER-only pages. Staff have no notification templates for tickets, approvals or refunds. |

### 2.7 Help requests: every surface

| Surface | file:line | Shows | Actions | Links to detail? |
|---|---|---|---|---|
| Model | `prisma/schema.prisma:1663` | status `PENDING→ACKNOWLEDGED→IN_PROGRESS→RESOLVED` or `CANCELLED`, priority, `message`, `responseText`, `acknowledgedAt`, `resolvedAt`, `resolvedById`, `slaDueAt` (never set) | – | – |
| API list | `app/api/academic/help-requests/route.ts:16` (re-exported at `/api/v1`) | role-scoped list; `?status`, `?studentId`, `?sessionId`. No paging | – | – |
| API create | same file, :140 | one active request per student and session (partial unique index). `:295` is a `TODO` with no notification | – | – |
| API detail / update | `app/api/academic/help-requests/[id]/route.ts:17,108` | GET for student (own), parent (child), staff (centre). PATCH with `ALLOWED_TRANSITIONS` (:8), `responseText`; students may only cancel; audited | all transitions + reply | – |
| Student workspace | `components/tutoring/StudentWorkspace.tsx:130-150` | "Stuck?" with a big button (`min-h-12`), plus a status line (`role="status"`) | ask | no; no cancel |
| Student help page | `app/dashboard/student/help/StudentHelpClient.tsx:138-147,168,209` | form with a **priority picker (Low…Urgent)**, plus open and resolved cards | submit | **no**. Cards are static, there is no cancel, and `CANCELLED` shows under "Open" because the filter is `status !== "RESOLVED"` (:78) |
| Tutor My Day | `app/dashboard/tutor/_home/MyDayClient.tsx:111-119,268-344` | stat tile + list (`any`) | **none** | **no** |
| Tutor live console | `components/tutoring/TutorConsole.tsx:167-170,189-197` | ✋ on the tile, banner in the focus panel | **"Mark helped" only** (RESOLVED). No "on my way", no reply | no (the focus panel is the de facto detail) |
| Notification | `lib/notifications.ts:51` | template points to the live console | – | the template is defined but nothing sends it |
| Supervisor / parent | – | nothing | – | – |
| Dead code | `components/dashboard/tutor/session/HelpRequestPanel.tsx` | acknowledge / resolve / view student | never rendered | – |

**No help-request detail page exists, at any route, for any role.**

---

## 3. Research

### 3.1 Target size and pointer input
- **WCAG 2.2 SC 2.5.8 Target Size (Minimum), AA**: targets at least 24×24 CSS px. A smaller target passes only if a 24px circle centred on it does not overlap another target or circle. Exceptions: equivalent, inline, user-agent and essential targets. https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- **SC 2.5.5 Target Size (Enhanced), AAA**: 44×44 CSS px. https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html
- **Apple**: "Create controls that measure at least 44 points x 44 points so they can be accurately tapped with a finger." https://developer.apple.com/design/tips/
- **Android/Material**: touch targets "at least 48dp×48dp. Larger is even better." https://developer.android.com/guide/topics/ui/accessibility/apps (Material's own pages are rendered by JavaScript and could not be fetched.)
- **NN/g**: targets at least about 1cm×1cm physical, spaced apart, larger for primary actions and for children; fingertips are 1.6–2cm wide. https://www.nngroup.com/articles/touch-target-size/
- **Fitts's law**: time to hit a target depends on its size and distance. A visible label next to an icon enlarges the target. https://www.nngroup.com/articles/fitts-law/
- **SC 2.5.1 Pointer Gestures (A)**: anything done with a multipoint or path gesture must also work with a single pointer. https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html
- **SC 2.5.7 Dragging Movements (AA)**: anything done by dragging must also work by single-pointer clicks or taps. The plan editor's up and down buttons already meet this. https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
- **SC 2.5.2 Pointer Cancellation (A)**: activate on the up-event, or allow abort or undo. https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html

### 3.2 Hover on touch
- **SC 1.4.13 Content on Hover or Focus (AA)**: content shown on hover must be dismissible, hoverable and persistent. https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html
- On touch, hover is emulated awkwardly or not at all, so information or affordances shown only on hover are lost. `@media (hover: hover)` and `(pointer: coarse)` detect the primary input; `any-hover` and `any-pointer` test every input. https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover and https://developer.mozilla.org/en-US/docs/Web/CSS/@media/pointer
- For this app, Tailwind v3's `future.hoverOnlyWhenSupported` wraps every `hover:` utility in `@media (hover: hover)`. That removes the "sticky hover" left after a tap on iPads in one line of config.

### 3.3 Whole-card click that stays accessible
- **Heydon Pickering, Inclusive Components "Cards"**:
  - Do not wrap the card in `<a>`, because the whole card becomes one verbose link name and secondary links break.
  - Make the heading's link the single primary link and stretch its `::after` over the card (card `position:relative`; pseudo-element `position:absolute; inset:0`).
  - Secondary controls only need `position:relative` (plus a z-index) to sit above it.
  - Downside: the card's text is hard to select. That matters little here.
  - https://inclusive-components.design/cards/
- **Adrian Roselli, "Block Links, Cards, Clickable Regions"**: same conclusion. Wrapping a card means "the entire string is read". Use the pseudo-element on the heading link, leave dead space around nested controls, and never put headings inside `<button>`. https://adrianroselli.com/2020/02/block-links-cards-clickable-regions-etc.html

### 3.4 Sortable tables, filters and search
- **WAI-ARIA APG Sortable Table**:
  - The header text is a `<button>` inside the `<th>`.
  - `aria-sort` goes on the one sorted column only.
  - The sort hint goes in `<caption>`.
  - Arrow icons are `aria-hidden`.
  - https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/
- **Adrian Roselli, "Sortable Table Columns"**:
  - `aria-sort` on one header only.
  - Show the direction by shape, not colour.
  - Some screen readers do not announce sort changes, so add a short live message.
  - https://adrianroselli.com/2021/04/sortable-table-columns.html
- **MoJ filter component**: checkbox or radio filters with an "Apply" button; the chosen filters are shown as removable tags; counts per option. https://design-patterns.service.justice.gov.uk/components/filter/
- **Next.js Learn, "Adding Search and Pagination"**:
  - Keep search, filter and page state in URL search params, which makes the page bookmarkable and shareable and lets the server render it.
  - Read them with the `searchParams` prop on the server, or `useSearchParams` on the client.
  - Use `router.replace` with a 300ms debounce, and reset `page` to 1 when the query changes.
  - https://nextjs.org/learn/dashboard-app/adding-search-and-pagination
  - The tutorial uses `use-debounce`; a plain `setTimeout` does the same job without a new dependency.
- **SC 4.1.3 Status Messages (AA)**: a result count such as "18 results returned" must be announced without moving focus, using `role="status"`. https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html

### 3.5 Children
- **NN/g, "Children's UX: Physical Development"**:
  - Fine motor skills are "very limited" at 3–5, "limited" at 6–8 and "well developed" at 9–12; children reach adult-range interaction around 11.
  - Young children need touch targets of **at least 2cm × 2cm**.
  - Avoid dragging under 9; offer tap alternatives.
  - https://www.nngroup.com/articles/children-ux-physical-development/
- **NN/g, "Kids' cognition"**:
  - Young children do not recognise abstract icons such as undo/redo arrows.
  - Under-7s are still building language skills.
  - Feedback must be explicit, not subtle.
  - https://www.nngroup.com/articles/kids-cognition/
- **NN/g, teenagers**: write at a 6th-grade reading level or below, avoid small click zones; teens give up quickly. https://www.nngroup.com/articles/usability-of-websites-for-teenagers/

### 3.6 Shared touch screens and live teaching
- **NN/g, "Very large touchscreens"**:
  - Make frequent targets larger.
  - Allow for reach and height.
  - Use an idle timeout.
  - Expect shared, non-private use.
  - Keep tasks short.
  - https://www.nngroup.com/articles/very-large-touchscreen-ux-design/
- **NN/g, "Dashboards: preattentive attributes"**: glanceable values use length or position, not colour, for magnitude. Keep it to one screen with minimal interaction. https://www.nngroup.com/articles/dashboards-preattentive/
- **Holstein & Aleven**: real-time teacher awareness tools (Lumilo) improved learning when teacher and tutor software worked together. This supports a console that shows who needs help, ranked, with one-tap responses. https://arxiv.org/abs/2104.01266
- **NN/g, "Confirmation dialogs"**: confirm only serious, irreversible actions, offer undo, and label buttons by outcome. Live-console status changes such as "On my way" and "Helped" should therefore be one tap with no dialog. https://www.nngroup.com/articles/confirmation-dialog/

---

## 4. Recommendations

### 4.1 One card primitive (UX-1)

Replace `ClickableCard` with `components/ui/Card.tsx`:
- **`Card`**: a static box. No hover style, so nothing that looks clickable is inert.
- **`LinkCard`**: a `Card` plus `href` and `title`.
  - The title renders as `<h3><Link className="after:absolute after:inset-0">`, on a card set to `relative`.
  - Secondary actions go in an `actions` slot rendered `relative z-10`, as separate `<button>`s or `<Link>`s, never nested in the primary link.
- **`StatTile`**: a `LinkCard` showing a number and a label. When `href` is omitted it renders a plain `Card`.

Rules:
1. **A card that looks clickable is clickable.** Use `hover:shadow` or a pointer cursor only on `LinkCard`.
2. **One primary action per card**: the stretched title link. It goes to the record's detail page, or to the list filtered to that subset for stat tiles.
3. **Secondary actions are explicit, labelled buttons**, at least 44px high, with 8px of dead space around them.
4. **States**:
   - Focus: `has-[:focus-visible]:ring-4` on the card, so the ring wraps the card.
   - Hover: a shadow or border change only, with no translate or scale. Set `future.hoverOnlyWhenSupported: true` in `tailwind.config.ts`.
   - Active: `active:scale-[.99]` or a background change, so taps get feedback on touch.
5. **No information only in hover or `title=`.** Status text must be visible or in the accessible name.
6. **Delete `ClickableCard`** after migrating `ActionCardsSection`.

### 4.2 One list toolkit, server-first, no new dependency (UX-2)

The ticket list and audit log already show the pattern: a GET form, whitelisted `searchParams`, server Prisma. Generalise it:
- `lib/list-params.ts`:
  - `parseListParams(searchParams, spec)` returns `{ q, sort, dir, filters, page, skip, take }`.
  - The spec whitelists the sortable keys, the filter enums, the default sort and the page size (default 25).
  - Unknown values fall back to the defaults; they are never passed to Prisma.
  - `listHref(base, current, patch)` builds links and drops `page` whenever a filter, sort or query changes.
- `components/list/ListToolbar.tsx` (server component, works without JS):
  - `<form method="get" role="search">` with a labelled `type="search"` input, filter `<select>`s or chips, a sort `<select>` with an asc/desc toggle, "Apply" and "Clear".
  - A **`<p role="status">` "N results"** line.
  - A small client enhancer, `SearchAutoSubmit`, submits the form after 300ms of typing with `setTimeout`. No `use-debounce`.
- `components/list/SortHeader.tsx`: a `<th aria-sort>` containing a `<Link>` that flips `dir`. The arrow is `aria-hidden` and shaped ▲/▼, and the sort hint goes in `<caption class="sr-only">`.
- `components/list/Pager.tsx`: Prev/Next plus "Page x of y", taken from the audit page.
- `components/list/EmptyState.tsx`: separate messages for "no records yet" and "no matches for these filters", with a Clear link.
- Search uses Prisma `contains` with `mode: "insensitive"` on 1–3 named fields, and the `where` always includes the centre scope.
- Client-side filtering stays only for lists that are bounded by design (the live console and one student's plan). Even those should read their state from the URL when it is shareable.

### 4.3 Help-request flow (UX-3, UX-4)

```
Student taps "I need help" (workspace)
  → HelpRequest PENDING, notification HELP_REQUEST to session tutor
     link = /dashboard/tutor/help/[id]
Tutor: console tile ✋ (ranked by need) ─ one tap → focus panel
       My Day card / bell / help inbox      → /dashboard/tutor/help/[id]
          actions: On my way (ACKNOWLEDGED) · Helping (IN_PROGRESS)
                   · Helped (RESOLVED) · Reply (responseText)
                   · Open in console (?focus=<enrollment>)
Student: workspace status line updates; /dashboard/student/help/[id]
         shows status timeline, tutor reply, Cancel (while open)
Supervisor: /dashboard/supervisor/help (+ [id]) — centre list,
         filters status/priority/tutor/date, time-to-acknowledge
```

- **One shared component**, `components/help/HelpRequestDetailPage.tsx`, mounted at per-role routes like the ticket pages (`/dashboard/{tutor,supervisor,student}/help/[id]`). The actions shown are those `ALLOWED_TRANSITIONS` permits for the viewer.
- Status actions are **single taps with no confirmation**. Only Cancel (student) asks "Are you sure?", because it cannot be undone.
- In the live console focus panel, replace the lone "Mark helped" with the same three-step buttons plus a quick-reply field.
- Fixes along the way:
  - Show `CANCELLED` under "Closed", not "Open".
  - Send the `HELP_REQUEST` notification on create, linking to the new detail page.
  - Type the My Day list (remove `any`).
  - Delete `HelpRequestPanel`.

### 4.4 Touch rules per role (UX-5, UX-6)

| Context | Rule |
|---|---|
| **All roles (baseline)** | Interactive targets at least **44×44 CSS px** (`min-h-11 min-w-11`; inline text links are exempt). At least 8px between adjacent targets. `hover:` only through `hoverOnlyWhenSupported`. No `title=`-only information. Every `onClick` sits on a `<button>`/`<a>`, never a `div`. Text at least 14px for controls. |
| **Student 9+** | 48px targets, an icon plus a text label on every action, plain language (Year 6 reading level), and explicit success feedback. |
| **Student 5–8** | **At least 64px (about 2cm on a 10" iPad) for primary actions**. One primary action per screen. Picture plus word labels with no abstract icons. No dragging. No priority choice on help ("I need help" is one button). Big status text instead of colour-only badges. Ties in with GAM-4's age band. |
| **Shared centre devices** | The idle timeout returns to the student's "what to do now" screen, or logs out between students (decision D6). No hover menus. The header user menu must be operable by tap. |
| **Tutor live console** | The ranked tile grid stays the home view. Tile tap opens focus, which is already URL-synced. Status actions are one tap, at least 48px, and grouped at the bottom of the focus panel where the thumb reaches on a tablet. The 15s refresh stays, and the help count appears in the page title. Plan-editor and attendance buttons grow from about 24px to 44px. |
| **Parent (phone)** | Single column; every tile links (child → assessment, invoice → payments). Lesson-chip status is visible text, not a tooltip. The notification dropdown is full width under `sm`. |

### 4.5 Dead ends (UX-8)
- Remove or wire the 7 handler-less buttons.
- Fix the role links in §2.6: hide cards a role cannot open, and add the missing ones.
- Delete the 6 unused components.
- Fix the "Send reminder" button, which shows a toast and sends nothing.

---

## 5. Decisions (2026-12-01)

These are **provisional defaults**, checked against outside evidence in §6 and to be confirmed with tutors, teachers, students and parents (see §6 "Validation plan"). The owner delegated them. They were taken from the recommendations below and stay consistent with the gamification (GAM-4) and staff-pay decisions (`docs/research/staff-scheduling-and-pay.md` §7).

| # | Question | Decision |
|---|---|---|
| D1 | Should students choose a help **priority**? | **No.** Students just ask. The console ranks requests by wait time, then how long the child has been stuck on the current plan item, then "not helped yet this session". Priority stays as a staff-only field. *Strong evidence.* |
| D2 | Can **parents** see their child's help requests? | **Each centre decides** (Admin › Centre Settings › Privacy, `Center.settings.privacy.parentsSeeHelpRequests`). **Default off.** When off, the API refuses parents: the list returns 403 and a single request returns 404. When on, parents see only their own children's requests. Centres that turn it on should tell students, and should let students aged 13+ see what parents see. *Moderate.* |
| D3 | Help **outside a live session**? | **Not now.** If it is built later: a question visible to the group and to staff, never a private 1:1 chat. Parents are copied for under-13s, replies only in staffed hours, and everything is logged (Child Safe Principle 8). *Strong on safeguarding.* |
| D4 | What decides the **age band**? | **Year level, falling back to date of birth,** for layout, touch size and privacy rules. Separately, a **reading-support override** applies when reading age is 2+ years behind, or under 8. It adds read-aloud and larger text but never switches to a younger-looking theme. Shared with GAM-4. *Moderate; the 2-year threshold is a judgement.* |
| D5 | Supervisor **money tiles**? | **Hide them.** Show an overdue count with no dollars or names. This matches staff-pay decision 2 (`supervisorCanSeeMoney`, default off). *Strong.* |
| D6 | **Idle sign-out** on shared student devices? | On centre devices: **12 min idle + 60 s warning during a live session; 4 min + 30 s when no session is running.** Session end signs out every device in the session, and the tutor console has a "Sign out all" button. **No idle sign-out on home devices.** Work is saved to the server first, so a sign-out loses nothing (WCAG 2.2.6); the warning lets the student extend (2.2.1). *Moderate; tune the times from logged idle gaps.* |
| D7 | **Page size**? | Students and parents: 20 cards with "Show more", no infinite scroll. Staff tables: 50 rows with numbered pages and a 25/50/100 choice. The live console is never paginated. *Moderate.* |

---

## 6. Decision evidence and validation plan (2026-12-01)

These are provisional defaults that tutors, students and parents still need to confirm. Each one checks the answer in `docs/research/ux-cards-lists-touch.md` §5 against outside evidence. **Verdict** says whether that answer stands.

---

### D1. Should students choose a help-request priority?

**Verdict: keep "No".** Students tap "I need help" and that is all. The tutor console ranks open requests by:
1. Wait time since the request.
2. Stuck signals: minutes with no progress on the current plan item, and repeated wrong attempts.
3. "Not helped yet this session", so a request from a child who hasn't been helped yet comes first.

The `priority` field stays, but only staff can set it, as an override. One optional extra for ages 9 and up: a single "I'm totally stuck / I can keep going meanwhile" toggle. Never offer "Urgent".

**Evidence**
- Ryan, Pintrich & Midgley (2001), *Avoiding seeking help in the classroom*. Help avoidance rises when asking feels like a threat to self-worth, and is higher among lower achievers. Extra steps or labels at the moment of asking add friction for exactly these children. https://public.websites.umich.edu/~pals/AERA2002%20handout.pdf
- Research on children's metacognition: under about 7–8, children systematically overestimate their own performance, and self-judgement accuracy improves with age. So a self-rated urgency score is unreliable. https://pmc.ncbi.nlm.nih.gov/articles/PMC3586194 ; https://boris.unibe.ch/101010/8/Van%20Loon%20et%20al.%2C%202017%20JECP.pdf
- EDM 2025, K-12 classes using an AI tutor: teachers mostly helped students who looked *idle*, while help-seeking in the software tracked *struggle*. The system should surface the struggle signal for the tutor. https://educationaldatamining.org/EDM2025/proceedings/2025.EDM.poster-demo-papers.276/index.html
- EDM 2024 queue simulation: when the queue is busy, prioritising students not yet helped today beat first-come-first-served for fairness. https://educationaldatamining.org/edm2024/proceedings/2024.EDM-short-papers.48/
- Holstein, McLaren & Aleven (2018), a study with 286 students: giving teachers real-time analytics (who is struggling) improved learning. https://par.nsf.gov/servlets/purl/10113028

**Confidence:** strong that children should not pick a priority. Moderate on the exact ranking formula.

**Risk if wrong:** a rare genuine emergency (injury, upset) gets no fast path. Mitigation: emergencies are handled verbally in the room. In online sessions, add a separate "Tell my tutor something's wrong" button that is not part of the help queue.

**Validate**
- Watch 5 sessions. How often does the request the tutor picks next differ from the console's top-ranked request? Why?
- Ask tutors whether "not helped yet" ranking feels fair or causes them to neglect children who are truly stuck.
- Ask children aged 9–12 whether a "can keep going" toggle makes sense to them, or whether they ignore it.

---

### D2. Should parents see their child's help requests?

**Verdict: keep "Not in v1", and tighten it.** Parents never see individual requests or their message text. A later weekly summary may show an aggregate, framed positively ("asked for help 3 times; tutor worked through fractions together").

Close the existing API path now. Parent GET on `/help-requests/[id]` currently allows parents to read requests. Remove that access so the API matches the UI. If parent visibility is added later, the student must see an indicator that it is on (ICO Std 11), and students aged 13+ must be able to see exactly what parents see.

**Evidence**
- ICO Children's Code, Standard 11: where parents can monitor a child, the child must get a clear, obvious sign that monitoring is active. Persistent monitoring can harm the child's sense of private space. https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/11-parental-controls/
- OAIC Children's Online Privacy Code exposure draft: has a best-interests duty and a division on monitoring and control. Submissions urge that monitoring be treated as an interference, not just a notice issue. Registration is due by 10 Dec 2026; re-check the final text then. https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code ; https://www.oaic.gov.au/__data/assets/pdf_file/0031/266728/Individual-30.PDF
- Help-avoidance research (Ryan et al., above): perceived audience judgement suppresses asking for help. A parent audience plausibly does the same; this is an inference, not studied directly.
- Learning-analytics attitude studies: students want control over who can access their data. Most studies are of university students, so this is weak for children. https://link.springer.com/article/10.1007/s40593-021-00254-2

**Confidence:** moderate. The regulatory direction is clear, but no study directly measures children's help-seeking under parental view.

**Risk if wrong:** parents feel the centre is hiding problems. Mitigation: tutors write session notes that mention persistent struggle.

**Validate**
- Parent survey: "What would you want to know about how your child asks for help?" Compare preferences for counts, themes and full messages.
- Student interviews (ages 10–16): "Would you still press 'I need help' if your parent could read it?"
- Pilot the weekly-summary wording with 5 parents. Check that they read it as normal and not as a sign of a problem.

---

### D3. Help outside a live session (homework help)

**Verdict: keep "Not now".** When it is built, it should not be 1:1 private chat. Build a homework question attached to the homework item, with these safeguards:
- Visible to the tutor *and* centre staff (supervisor or admin), with parents copied for under-13s, so there is never a private adult-child channel.
- Text only, no attachments of the child's face.
- Replies only within staffed hours, with an auto-reply giving the expected reply time.
- Fully logged and audited.
- Reuses the ticket model.

Until then, the homework screen tells the child "Bring this to your next session" and lets them flag the item, so it appears on the tutor's plan.

**Evidence**
- National Principles for Child Safe Organisations, Principle 8: online environments must minimise opportunities for harm. In practice organisations apply this as "staff should not privately message children". https://www.childsafety.gov.au/node/1122 ; https://www.ryde.nsw.gov.au/files/assets/public/library/online-safety.pdf
- Victorian Department of Education Child Safety Code of Conduct and messaging guidance: contact students only through official channels with a valid educational purpose, and no personal chats. https://www.vic.gov.au/department-education-child-safety-code-conduct ; https://www.vic.gov.au/email-and-instant-messaging
- eSafety guidance for one-to-one online work with students: follow policies on working alone with children, and add extra safeguards. https://esafety.gov.au/about-us/blog/covid-19-5-steps-keep-students-safe-during-online-learning
- Workload: an unstaffed async channel creates unpaid work. Under staff-pay decision 6, work outside sessions is paid only if it is booked.

**Confidence:** strong on the safeguarding constraints. Moderate that demand justifies building it.

**Risk if wrong:** families move to tutors' personal phones or WhatsApp, which is a worse safeguarding outcome. Watch for this.

**Validate**
- Ask tutors how often families contact them outside the platform today, and through which channel.
- Track for 6 weeks how many homework items are flagged "bring to session".
- Ask parents whether a reply within 24 hours on school days is useful, or too slow to matter.

---

### D4. Age band for UI presentation

**Verdict: refine.** Use two separate inputs. Do not use one number for everything.
1. **Base band (layout, target size, gestures, privacy and gamification rules): Year level.** If Year level is missing, derive it from date of birth using the centre's state school-entry rule. Bands: 5–8 ≈ Foundation–Year 2/3, 9–12 ≈ Years 3/4–6, 13–16 ≈ Year 7+.
   - Motor skills and legal or privacy duties follow chronological age, not attainment. Privacy codes are written by age.
   - So rules from privacy codes (ICO, OAIC) use date of birth when it is known.
2. **Reading-support override:** if the latest reading assessment age is at least 2 years below chronological age, *or* below 8, switch on the following, whatever the base band:
   - read-aloud
   - icon + word labels
   - shorter copy
   - larger text

   The override only *adds* support. It never moves a child into a younger-looking theme, because an 11-year-old shown a "little kids" look is a known dignity problem. Tutors can turn it on or off per student.

**Evidence**
- NN/g, physical development: fine motor skill improves by age band (very limited at 3–5, limited at 6–8, well developed at 9–12), and needs larger targets and no dragging under 9. This is tied to age, not reading. https://www.nngroup.com/articles/children-ux-physical-development/
- Grattan Institute, *Targeted Teaching* (2015): within one Year level, the most and least advanced 10% are 5–6 years apart, and up to 8 in Year 8 maths. Year level is a poor proxy for reading. https://grattan.edu.au/report/targeted-teaching
- ICO Children's Code age bands, and OAIC draft code duties by age: privacy obligations follow age. https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/
- NN/g, teenagers: write at roughly a 6th-grade level for everyone, so plain copy helps all bands. https://www.nngroup.com/articles/usability-of-websites-for-teenagers/

**Confidence:** moderate. The split is well grounded. The 2-year threshold and the band cut-offs are my inference; there is no study of these exact numbers.

**Risk if wrong:** older weak readers feel babied, or young strong readers get cluttered screens. The override is per student, so tutors can fix individual cases.

**Validate**
- Think-aloud with 3 students who trigger the override (age 9+, reading age at least 2 years lower): task success and comfort ("does this look like it's for little kids?").
- Ask tutors whether the auto-flag matches the children they would choose by hand. Target at least 80% agreement.
- Compare help-request rate and plan completion before and after for children with the override on.

---

### D5. Should CENTER_SUPERVISOR see revenue and outstanding money tiles?

**Verdict: keep "Hide".** It stays consistent with staff-pay decision 2 (`supervisorCanSeeMoney` = false). Show supervisors operational tiles instead:
- overdue *count*, with no dollar amount and no family names
- attendance
- fill rate
- catch-ups due

If the setting is on, show the money tiles *and* grant the finance read permission. Never show a tile whose link returns 403.

**Evidence**
- OAIC guidance: staff should only access the personal information their role needs. https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/handling-personal-information/protecting-customers-personal-information
- OAIC APP 11 guidelines: access controls and audit trails are reasonable security steps. https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-11-app-11-security-of-personal-information
- `staff-scheduling-and-pay.md` §7 decision 2: supervisors get the ops view with no money figures. The two decisions must match.

**Confidence:** strong as a default, because it is least privilege. Whether supervisors *need* the figures is a business question.

**Risk if wrong:** supervisors can't chase overdue families. The overdue count mitigates this, and a centre can turn the setting on.

**Validate**
- Ask 2–3 supervisors what decisions they make each week that need a dollar figure, rather than a count.
- Check whether supervisors ask finance for numbers in the first month (log the requests).

---

### D6. Idle sign-out on shared student devices

**Verdict: refine** the single 10-minute rule into one rule per context. The rule applies only on devices a staff member has marked as "centre device" (a device cookie), never on home devices.

| Context | Idle before warning | Warning | Then |
|---|---|---|---|
| In a live session on a centre device | 12 min | 60 s full-screen "Are you still there?" with a big "I'm here" button and the child's first name and avatar | Sign out to the student picker |
| Centre device, no live session (before or after the session) | 4 min | 30 s | Sign out |
| Session ends (tutor ends it, or end time + 10 min) | n/a | 60 s countdown | Sign out every student device in that session |
| Home device | No idle sign-out for students | n/a | Sign out after 7 days of inactivity (the normal session lifetime) |

Supporting rules:
- Work in progress (answers, drafts) is autosaved to the server on every change and kept at least 20 hours. A timeout therefore loses no work, which meets WCAG 2.2.6, and the warning text says "your work is saved".
- "I'm here" counts as an extension, with unlimited extensions while in a session (WCAG 2.2.1 Extend allows this).
- The tutor console shows who is signed in on each device and has "Sign out all", the same idea as Clever's teacher class log-out.
- The times are centre settings, within a range of 2–20 minutes.

**Evidence**
- WCAG 2.2 SC 2.2.1 (Level A), Extend option: warn before expiry, give at least 20 s to extend with a simple action, and allow at least 10 extensions. https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html
- WCAG SC 2.2.6 (Level AAA): warn of any timeout that causes data loss, unless data is kept for 20 hours or more. Server-side autosave meets it. https://www.w3.org/WAI/WCAG21/Understanding/timeouts.html
- NIST SP 800-63B-4: inactivity timeout is optional at AAL1, and at most 1 hour at AAL2. 12 minutes is well inside that; the real driver is the next child on the device. https://pages.nist.gov/800-63-4/sp800-63b/session
- Shared-device practice:
  - Chromebook managed sessions use a configurable idle action of "exit session". https://support.google.com/chrome/a/answer/3017014
  - Shared iPad has a configurable logout-on-inactivity timer, with a 2-minute auto-lock that can't be changed. https://support.apple.com/guide/deployment/dep6fa9dd532
  - Clever relies on manual and teacher-triggered log-out. https://help.waterford.org/teacher-portal/logging-out-on-a-browser-after-logging-in-with-clever ; https://www.clever.com/march-product-release-notes
  - A US district used 30 minutes on student Chromebooks, which is long for small groups that rotate.
- NN/g, large shared touchscreens: use an idle timeout and expect shared, non-private use. https://www.nngroup.com/articles/very-large-touchscreen-ux-design/

**Confidence:** moderate. The standards fix the warning UX firmly. The exact minutes are judgement, because no source tests idle times for children's tutoring.

**Risk if wrong:** too short, and a child doing paper work is signed out mid-task (annoying, but no data is lost). Too long, and the next child sees the previous child's work. The bulk sign-out at session end removes most of that second risk.

**Validate**
- Log idle gaps per student during sessions for 4 weeks. Set the in-session time at the 95th percentile of genuine gaps where the child came back to the device.
- Watch 5 shift changes. Count how often the next child finds the previous child still signed in.
- Test the warning with students aged 5–7: can they find and tap "I'm here" without help?

---

### D7. Default page size for lists and tables

**Verdict: keep 25 and 50, but choose the control by role.**

| Role | Lists | Control |
|---|---|---|
| Student and parent | Card lists of 20 items | "Show more" button, no infinite scroll. Lists that usually hold 20 or fewer show everything with no control. |
| Staff | Data tables of 50 rows | Numbered pagination with a page-size choice of 25, 50 or 100. Page, filter and sort are kept in the URL. A total count is shown. |
| Live console | n/a | Never paginated, because a group holds at most 25. |

**Evidence**
- NN/g, infinite scrolling: it hides footers and hurts goal-directed finding. A Load More button removes most of these problems. https://nngroup.com/articles/infinite-scrolling-tips
- NN/g, alternatives to pagination: Show More fits small and medium sets; avoid infinite scroll for large ones. https://www.nngroup.com/articles/alternatives-pagination-listing-pages/
- Baymard: a "Load more" hybrid outperformed both pagination and infinite scroll for browsing. https://baymard.com/blog/external-load-more-vs-pagination-vs-infinite-scroll
- SAP Fiori table-loading guidance: use paging or growing for data tables, and choose by task (find a known row versus browse). https://www.sap.com/design-system/cx-ux-best-practice-guide/patterns/table-loading-behavior

**Confidence:** moderate. The pattern choice is well supported; the exact numbers are convention.

**Risk if wrong:** small. Staff scroll a bit more or change the page size.

**Validate**
- Log page-size changes. If more than 30% of a table's users switch to 100, raise that table's default.
- Staff think-aloud: "find invoice X" or "find student Y". Measure time and whether they used search or paging.

---

### Validation plan

| Who | Method | Decisions | Metric that decides |
|---|---|---|---|
| Tutors (5) | Classroom observation of 5 live sessions, then a 20-minute debrief | D1, D6 | Console-rank vs actual pick agreement ≥70%; forced re-logins ≤1 per session; next child never sees the previous child's data |
| Students, 3 per age band (5–8, 9–12, 13–16) | Think-aloud on tablet: ask for help, survive the idle warning, find homework | D1, D4, D6 | ≥80% task success unaided; the 5–8 group taps "I'm here" within 20 s |
| Older weak readers (3) | Think-aloud with the override on and off | D4 | Success up with no "babyish" complaints |
| Parents (survey of 30+, plus 5 interviews) | Preferences on help visibility and homework messaging | D2, D3 | Majority are content with the weekly aggregate; demand for async help ≥40% before building it |
| Supervisors (2–3) | Interview, plus a 1-month log of finance requests | D5 | Fewer than 2 money requests per week keeps the default |
| Staff (5) | Table task timing and page-size telemetry | D7 | Median find time under 30 s; page-size switch rate under 30% |
| All | Telemetry for 4–6 weeks: idle gaps, help wait times, flagged homework items | D1, D3, D6 | Tune the numbers to the 95th percentile of real use |

Re-check the OAIC Children's Online Privacy Code after registration (due 10 Dec 2026) and update D2 and D4 if the age thresholds or monitoring rules change.

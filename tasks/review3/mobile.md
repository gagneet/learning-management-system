# Review 3: parent and student screens on a phone and a tablet

**Status (2026-12-10):** Done (2.7.0): PR #206 (parent screens: M-1, M-2, M-6), PR #207 (ages 5–8: M-3, M-7, M-10), PR #208 (other student screens and dark level bars: M-4, M-5, M-8, M-9). Re-check list below after the deploy.

Part of `tasks/ops/OPS-5-review-3.md`.

## What was checked

- Live demo https://lms.gagneet.com (v2.6.0), 2026-12-10, read-only: sign in, open pages, nothing pressed that saves.
- Headless Chromium (Playwright), touch on, at **390 × 844** (phone, mobile viewport) and **820 × 1180** (tablet).
- **Light** and **dark** theme on every page (theme classes set on `<html>` in the browser; the account's saved theme
  was not changed). Gray was not covered here.
- Accounts: `parent1@lms.com` (2 children), `parent.tran@lms.com` (1 child), `student.young@lms.com` (5–8),
  `student.middle@lms.com` (9–13), `student.teen@lms.com` (14+).
- Pages: every link in the role's menu and on its Home that stays in the role's area, plus `/dashboard/profile`,
  `/dashboard/settings` and `/courses`. Parent: Overview, Sessions, Year Levels & Progress, Payments (all, paid, one
  invoice), Support Tickets, Permissions. Student: Home, My Sessions, the live session page, Homework, My Goals,
  My Achievements / Stars, Catch-ups, My Assessment / Map, Request Help, Browse Courses, one exercise (start screen).
- Checks per page: `document.documentElement.scrollWidth` and the layout viewport width against the device width
  (a phone browser widens the layout viewport when content overflows, so `innerWidth` alone hides it), every element
  whose right edge passes the screen, and a full-page screenshot.
- The first-visit tour was hidden in the page, not closed (closing it saves "seen").

## Confirmed working

- Tablet (820 px), light and dark: every student page for ages 9–13 and 14+; every parent page apart from the header
  (M-2); every page for ages 5–8 apart from the Home plan cards (M-7).
- Phone (390 px): every student page for ages 9–13 and 14+ apart from Home (M-4, M-5); Payments, invoice, Sessions,
  Year Levels & Progress and Support Tickets content for parents (the header is M-1).
- The 14+ phone header (menu button, Help, bell) fits; its drawer holds the whole menu.
- Tables on Payments, the invoice and Sessions fit or scroll inside their card.
- The ages 5–8 rail moves to the bottom on a phone and stays in view (sticky).

## Findings

| # | Page | Width | Theme | What overflows or breaks | Likely cause in the code |
|---|------|-------|-------|--------------------------|--------------------------|
| M-1 | Every parent page (incl. profile, settings) | 390 | both | Page is 703–715 px wide; the header tabs run off the screen and the page scrolls sideways. | `components/shell/ParentNav.tsx`: 152 px logo + four `shrink-0` tabs + More + child switcher + bell + account in one row; the nav is `min-w-0 flex-1` with nothing to stop the tabs spilling out. |
| M-2 | Every parent page | 820 | both | No overflow, but "Year Levels & Progress" runs under the child switcher and **Payments** and **More** are hidden behind it: Permissions and Support Tickets can't be reached from the menu. | Same row: four tabs (≈ 520 px) never fit beside the switcher below 1200 px (`SHOWN = 4`). |
| M-3 | Every ages 5–8 page | 390 | both | Page is 436 px wide; the bottom rail runs off the right edge and the red **Help** button is cut in half. With the Courses tile (enrolled student) it would be ≈ 510 px. Worse than it looks: the phone widens its layout viewport to 436 × 944, so the sticky bar sits at 861–944 px, **below the visible 844 px screen** — Help and the tiles can't be seen without zooming out. | `components/shell/YoungRail.tsx`: fixed 64 px tiles, 52 px avatar, 64 px Help and gaps add up to more than 390 px. |
| M-4 | Ages 9–13 Home | 390 | both | Page is 675 px wide; the whole column widens to fit the **Continue: …** button on one line. | `components/student-home/MiddleHome.tsx`: the page grid has no columns below `lg`, so its implicit track grows to the min-content of the `truncate` (nowrap) span, which has no `min-w-0` inside the flex button. |
| M-5 | Ages 14+ Home | 390 | both | Page is 583 px wide; the Subjects card is 566 px. | `components/student-home/TeenHome.tsx`: same implicit grid track, sized by the Subjects table's `min-w-[520px]`, so its `overflow-x-auto` wrapper never gets to scroll. |
| M-6 | Parent Permissions | 390 | both | The description under "Session recordings" and "Photos of written work" is squeezed into a 70 px column, one or two words a line. | `components/tutoring/ConsentSettings.tsx`: the text is `flex-1` (basis 0) in a wrapping row, so the switch (≈ 170 px) never wraps below it. |
| M-7 | Ages 5–8 Home | 820 | both | The three plan cards sit in three ≈ 180 px columns: titles wrap to six lines and **Start** fills its button edge to edge. | `components/student-home/YoungHome.tsx`: `md:grid-cols-3` starts at 768 px, where the rail leaves about 600 px. |
| M-8 | Ages 9–13 header | 390 | both | No **Ask for help** button on a phone; the tab row scrolls sideways with "My Sessions" cut and **More** off screen, with no sign there is more. | `components/shell/StudentTabs.tsx`: `HelpButton` is `hidden sm:inline-flex`; five tabs in an `overflow-x-auto` strip. |
| M-9 | Parent Overview and Year Levels; 14+ Subjects; 9–13 and 5–8 level maps | both | dark | Lessons not yet done are drawn light grey or white, brighter than the done ones, so the bar reads the wrong way round; 5–8 stepping stones to come are white discs. | `components/ui/LevelProgress.tsx`: the "to do" colour `#E3E1DC` is an inline style with no dark value; the path variant uses `bg-white` with no `dark:` class. |
| M-10 | Every ages 5–8 page | 390 | both | The account menu (avatar on the bottom bar) opens to the right of the avatar, at 372–632 px: off the screen. | `components/shell/AccountMenu.tsx`: the `rail` variant always opens `left-full`, which suits the tablet side rail but not the phone bottom bar. |

## Fixes

| Findings | Fix | PR |
|----------|-----|----|
| M-1, M-2, M-6 | Parent header: below 768 px every tab sits under **Menu** (small logo; the child switcher shows initials, the name stays for screen readers); from 768 px Overview and Sessions show and the rest sit under **More**; all tabs from 1200 px. Permissions: the words keep a 15rem basis so the switch wraps under them. | #206 |
| M-3, M-7, M-10 | Ages 5–8 rail: below 768 px the tiles share the row (`flex-1`, up to 64 px), Help is 56 px; the account menu opens upwards from the bottom bar. Home plan cards: three columns from 1024 px. | #207 |
| M-4, M-5, M-8, M-9 | `grid-cols-1` on the 9–13 and 14+ Home grids (and `min-w-0` on the truncated Continue label); 9–13 header: tabs under **Menu** below 640 px and the help button shown as **Help**; `LevelProgress` dark colours for lessons to come. | #208 |

## Re-check on the live site after the next deploy

Same script, same accounts, both widths, both themes:

1. 390 px, `parent1@lms.com`: every parent page is 390 px wide; the header shows the small logo, **Menu**, the child
   initials, bell and account; **Menu** opens left-aligned and lists all six tabs.
2. 820 px, `parent1@lms.com`: Overview, Sessions, **More**, child switcher, bell and account, none overlapping; **More**
   lists Year Levels & Progress, Payments, Permissions and Support Tickets.
3. 390 px, Permissions: each switch sits under its description; the description runs the card's width.
4. 390 px, `student.young@lms.com` (real phone or `isMobile` emulation): the bottom bar fits and stays at the bottom of the
   visible screen (Help fully on screen) on Home, Learn, Stars, Map, Help; the avatar's menu opens upwards, on screen.
5. 820 px, `student.young@lms.com` Home: plan cards stacked one per row.
6. 390 px, `student.middle@lms.com` Home and `student.teen@lms.com` Home: 390 px wide; the Subjects table scrolls inside
   its card.
7. 390 px, `student.middle@lms.com`: header shows the owl, **Menu**, **Help** and account; **Menu** lists every tab.
8. Dark theme: parent Overview and Year Levels & Progress, teen Subjects, middle and young level maps: lessons to come
   are darker than lessons done.

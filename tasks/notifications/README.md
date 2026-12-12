# Notifications and alerts: one pattern (planned 2026-12-10)

The owner asked: "Notifications and alerts also need to be a consistent pattern across the application."
Milestone 7 (Navigation & UX). Featuretrace tag: `notifications`. One PR per slice, chained (each branches off the
previous). Labels: enhancement, ux, accessibility.

## What the app does today (audit, master at 2.2.1)

| Pattern | Where | Call sites | Look and wording | Accessibility | Problems |
|---|---|---|---|---|---|
| In-app notification (bell) | `lib/notifications.ts` (23 templates), `components/NotificationBell.tsx`, `NotificationProvider.tsx` (30 s poll), `/api/notifications` | Bell in `TopBar` (staff, teens) and `ParentNav`; **not** in `StudentTabs` (ages 9–13) or `YoungRail` (5–8) | Emoji in titles *and* as the icon (shown twice for some), Title Case and "!" in some titles ("🏆 Achievement Unlocked!"), sentence case in newer ones ("Badge earned"). Unread tint `bg-blue-50`, badge `bg-red-600`, links `text-blue-600`: none from `lib/design/tokens.ts` | Button has a good name and `aria-expanded`; focus does not move into the panel or back to the bell on Escape; new arrivals are not announced; emoji are read out ("SOS button Help Request") | `priority` is stored but never shown (`getNotificationColor` is imported and unused); "Clear all" deletes everything at once with no undo; time is relative only |
| Server-side creation | 13 places write `prisma.notification.create/createMany` by hand: `api/academic/help-requests`, `api/v1/absences` (×3), `api/tickets`, `api/tickets/[id]/comments`, `api/v1/student-placements/[id]/lesson-completions`, `api/v1/promotion-tests/[id]/attempts`, `lib/academic/lesson-progress.ts`, `lib/tutoring/session-report-db.ts`, `lib/rewards/badges.ts`, `scripts/remindUnresolvedSessions.ts` (12 writers), plus `POST /api/notifications` | 13 (12 + the API route) | Seven use `createNotification()` and copy six fields across; four read `NOTIFICATION_TEMPLATES[...]` and rebuild the row themselves; each has its own try/catch and log line | n/a | No single path: easy to forget the link, the catch, or the centre time. `POST /api/notifications` has no caller in the app and lets any signed-in user write any title, message and link to a person they share a course or session with. `PATCH /api/notifications` has no caller either |
| Unused templates | `HOMEWORK_SUBMITTED`, `HOMEWORK_GRADED`, `SESSION_STARTING`, `SESSION_CANCELLED`, `PARENT_MESSAGE`, `TUTOR_NOTE`, `GOAL_ACHIEVED`, `AWARD_REDEEMED`, `AWARD_FULFILLED` | 0 senders | Several link to tutor pages whatever the reader's role (`SESSION_STARTING`), two have no link | — | Dead code that looks like a contract |
| Inline form message (error / done) | `<p role="alert" className="text-sm text-[#9B2A20] ...">` hand-written next to buttons | 34 `role="alert"` in 34 files; ~30 `role="status"` done messages | Five different reds (`#9B2A20` ×14, `#B42318` ×5, `need-help` ×6, `red-700` ×6, `red-600` ×1) and three dark variants | Mostly announced; 2 files show errors with no `role="alert"`, 3 show "Saved" with no `role="status"` | Same thing written 34 ways |
| Banner | `components/ui/Banner.tsx` (warning, info, danger, success; icon + words) | 25 uses in 18 files | Good: icon plus words, never colour alone | `role="alert"` for danger, `status` otherwise | Hex colours copied by hand (the tints match `NEED_STATES` but border and ink are not tokens); 34 files hand-roll the same boxes (`bg-[#FDECEA]`, `bg-[#E9F5EE]`, …) |
| Save bar status | `components/templates/FormPage.tsx` `SaveBar` + `SaveStatus.tsx` | settings and admin forms | Green / red words | `role="status"` wrapper, error `role="alert"` | Fine; becomes the model for inline messages |
| Toast | `LessonDetailClient.tsx` (student lesson page): fixed top-right, disappears after 3.5 s | 1 (the other "toast" in `AssessmentGridClient` already renders a Banner) | White on `#1F5C39` / `#8A2F28` | Disappears before a slow reader or a screen reader user can act (WCAG 2.2.2) | Only toast in the app; nothing else needs one |
| Browser confirm | `window.confirm` in `StudentManagement.tsx`, `HelpRequestActions.tsx`, `FinanceForms.tsx` | 3 | Browser chrome, not themed, wording varies | Browser dialog, but cannot be styled for the young band, blocks the page | Inconsistent with every other in-page action |
| Empty states | `components/list/EmptyState.tsx` (lists, "No matches." + Clear) | 24 uses; ~85 hand-written "No … yet" lines | Fine in lists; elsewhere free text | Plain text | No rule for non-list empties |
| Error and not-found pages | none (`app/error.tsx`, `app/not-found.tsx` do not exist) | — | Next.js default, unstyled, no way back | — | A crash or a bad link is a dead end |
| Email | `lib/email.ts` `sendEmail()` (plain text, no-op without a host) | 2: session report release, staff invitation | Each caller writes its own greeting and link line | Plain text, fine | Not tied to the notification it copies |

Centre time: messages that include a date already format it at creation with `whenLabel()` / `formatInZone()` in the
centre's zone; the bell shows only relative time ("5m ago"), which is zone-free. Themes: the bell and Banner have dark
variants; the Gray theme only remaps `bg-white`, so tinted boxes stay light in Gray (acceptable, contrast holds). Age
bands: students aged 5–13 never see the bell, so badge and promotion notifications written for them go unread.

## The pattern

### Which tool for which situation

| Situation | Use | Never |
|---|---|---|
| Something happened that another person must know about later (help asked, absence reported, report released) | `notify()` / `notifyAll()` from `lib/notifications-db.ts` → the bell | `prisma.notification.create` anywhere else |
| The same, and the family may not open the app | `notify(..., { email })` (NOT-7) | A separate `sendEmail` with its own wording |
| The result of the action the person just took (saved, refused) | `FormMessage` next to the button (`tone="error"` → `role="alert"`, `tone="done"` → `role="status"`) | A toast, colour alone, a raw server message |
| A state of the whole page or record (over capacity, read only, released) | `Banner` | A hand-rolled tinted box |
| Form with a sticky save bar | `SaveBar` + `SaveStatus` (built on `FormMessage`) | |
| A destructive or one-way action | `ConfirmButton` (two-step, in place) (NOT-4) | `window.confirm` |
| Nothing to show | Lists: `EmptyState`; elsewhere one `text-ink-2` line "No X yet." plus the next step as a link | An empty box, or a sentence that blames the reader |
| A crash or a bad address | `app/error.tsx`, `app/not-found.tsx` (NOT-5) | The framework default |

No toasts. Everything the app says stays on screen until the person moves on.

### Actionable or informational (NOT-10)

An **actionable** notice asks the reader to do something. Once the item is dealt with, by anyone, the app marks it read for
everyone told (`settleNotifications` in `lib/notifications-db.ts`, matched on the type and the item's id in the row's
`data`; types in `SETTLED_TYPES`, `lib/notifications.ts`). An **informational** notice tells the reader something; it
stays until they open or clear it, and the app never marks it read for them. Notices are never created as data: the
seed raises them through the same functions the app uses.

Settling sets `read` and `settledAt`; the bell shows **Done** (icon and word) on a settled notice. Opening one: an item
already dealt with shows a success `Banner` "Already dealt with: {resolved|approved|declined} by {name} at {time}"
(`helpDealtWith`, `approvalDealtWith`, centre time) and no step buttons; an item that no longer exists lands on its list
with an info `Banner` (`HELP_GONE` on Help Requests `?gone=1`, `APPROVAL_GONE` on Approvals, `SESSION_GONE` on My
Sessions `?gone=1`).

| Type | Kind | Settles when | Where |
|---|---|---|---|
| `HELP_REQUEST` | Actionable | The request leaves Waiting: on my way, helping, helped, cancelled, closed with its session | `moveHelpRequests` (`lib/help-requests-db.ts`), the only writer of help-request changes |
| `LESSON_SUGGESTION_RECEIVED` | Actionable | The suggestion is accepted or declined (read for every decider) | `notifySuggestionDecided` (`lib/curriculum/lesson-suggestions.ts`) |
| `SESSION_UNRESOLVED` | Actionable | The session leaves Scheduled (started, or resolved as ran / did not run) | `PUT /api/academic/sessions/[sessionId]` |
| `REDEMPTION_WAITING` | Actionable | The prize is handed out or turned down (read for every admin, supervisor and tutor told) | `PATCH /api/v1/award-redemptions/[id]` |
| `SESSIONS_UNRESOLVED_CENTRE` | Actionable | Not settled: it counts several sessions; the next day's run tells again only while some are left | Follow-up |
| `TICKET_ASKED` | Actionable | Not settled yet (could settle on the first staff reply or on close) | Follow-up |
| `ASSESSMENT_READY_FOR_PROMOTION` | Actionable | Not settled yet (could settle when the promotion test is set or sat) | Follow-up |
| `ASSESSMENT_LESSON_SUBMITTED` | Actionable | Not settled yet (could settle when the lesson is marked) | Follow-up |
| `ABSENCE_REPORTED`, `ABSENCE_WITHDRAWN`, `ATTENDANCE_NOTICE` | Informational | — | |
| `TICKET_REPLY`, `SESSION_REPORT_READY`, `LESSON_SUGGESTION_DECIDED`, `HOMEWORK_ASSIGNED`, `CHILD_HOMEWORK_ASSIGNED` | Informational | — | |
| `ACHIEVEMENT_EARNED`, `CHILD_BADGE_EARNED`, `ASSESSMENT_PROMOTED` | Informational | — | |
| `REDEMPTION_DECIDED`, `CHILD_REDEMPTION_DECIDED` | Informational | — | |
| `GROUP_GOAL_SET` (AUD-ui-6, each student once, not on an edit) | Informational | — | |

Refunds and role changes send no notification today (they wait in **Approvals**), so there is nothing to settle; a
"waiting for you" notice added for them must settle in the approve and reject routes the same way. An expired lesson
suggestion is not settled (it is no longer decidable either).

### Severity → token

One mapping, kept in `lib/design/tokens.ts` as `NOTICE_TONES` (NOT-3), used by Banner, FormMessage and the bell:

| Severity | Banner tone | Notification priority | Token (tint / border / ink) | Icon (lucide) |
|---|---|---|---|---|
| Act now | `danger` | `URGENT` | `NEED_STATES.help` tint `#FDECEA`, border `#F4C7C2`, ink `#9B2A20` | `OctagonAlert` |
| Act soon | `warning` | `HIGH` | `NEED_STATES.stuck` tint `#FCF5DD`, border `#EBD9A4`, ink `#6B4E05` | `AlertTriangle` |
| For your information | `info` | `MEDIUM` | `NEED_STATES.waiting` tint `#EAF0FA`, border `#C9D8F0`, ink `#1E4A94` | `Info` |
| Good news / done | `success` | `LOW` | `NEED_STATES.on_track` tint `#E9F5EE`, border `#CFE6D8`, ink `#1F5C39` | `CheckCircle2` |

Dark theme: the existing `dark:*-950/40` surfaces and `*-100`/`*-300` text stay. Severity is always colour plus a word
or icon with a text alternative, never colour alone.

### Wording

- **Notification title:** what happened, sentence case, 2–5 words, no emoji, no "!" ("Help requested", "Badge earned",
  "Session report ready"). The icon comes from the type, not the text.
- **Notification message:** one sentence naming the person and the thing, ending with a full stop. Dates in the
  centre's zone, formatted at creation (`whenLabel` / `formatInZone`).
- **Every notification has a link** to the thing it is about, in-app (`/…`), for the reader's role.
- **Errors:** what went wrong and what to do, in the app's words: "Couldn't save the note. Try again." Never a status
  code or stack text. Server messages that are already plain sentences may be shown as they are.
- **Done:** past tense, short: "Saved.", "Invitation sent.", "Marked as resolved."
- **Students aged 5–8:** short words, no blame; read-aloud friendly (`font-read`).
- Australian English throughout.

### Accessibility

- Errors: `role="alert"`; done and progress messages: `role="status"` (both polite enough to be heard once).
- Banner danger is `role="alert"`, other tones `role="status"`.
- The bell: focus moves into the panel when it opens and back to the bell on Escape; a polite live region says
  "1 new notification" when the unread count rises; icons are `aria-hidden` with the type's word in text.
- Nothing disappears on a timer.
- Tested in Light, Gray and Dark (contrast ≥ 4.5:1 for text).

## Slices

| Slice | What | Status |
|---|---|---|
| [NOT-1](../archive/notifications/NOT-1-one-creation-path.md) | One server path for creating notifications; every type has a link; unused types and the open `POST`/`PATCH /api/notifications` removed | Done (2.5.0, PR #151) |
| [NOT-2](../archive/notifications/NOT-2-bell.md) | The bell: token colours, icons per type, severity shown, titles reworded, focus and live region, two-step Clear all | Done (2.5.0, PR #156) |
| [NOT-3](../archive/notifications/NOT-3-inline-messages.md) | `NOTICE_TONES` token; Banner from tokens; `FormMessage`; the 34 hand-written inline errors and the one toast moved onto them | Done (2.5.0, PR #158) |
| [NOT-4](../archive/notifications/NOT-4-confirm.md) | `ConfirmButton` replaces the three `window.confirm` calls | Done (2.7.0) |
| [NOT-5](../archive/notifications/NOT-5-error-pages.md) | `app/error.tsx` and `app/not-found.tsx` in the house style | Done (2.7.0) |
| [NOT-6](../archive/notifications/NOT-6-student-notices.md) | Students aged 5–13 see what is sent to them: News card | Done (2.6.0) |
| [NOT-7](NOT-7-email.md) | Email goes through `notify()`; one plain-text layout | Todo (after OPS-1) |
| [NOT-8](../archive/notifications/NOT-8-empty-states.md) | Empty-state wording sweep | Done (2.7.0) |
| [NOT-9 = LP-15](../archive/lessons/LP-15-suggestion-follow-ups.md) | Lesson suggestions: leaders notified when one arrives, the tutor told the decision (planned in lessons) | Done (2.8.0, PR #211) |
| [NOT-10](../archive/notifications/NOT-10-from-the-data.md) | Notifications follow the data: seed raises events through the app, clears old rows; dealt-with items settle their notifications | Done (2.8.0, PR #215) |
| [NOT-11](../archive/notifications/NOT-11-parent-homework-notice.md) | Tell parents when homework is set (`CHILD_HOMEWORK_ASSIGNED`, one per child) | Done (2.10.0, PR #235) |

Every slice: tests first (negative → positive → edge), strict TS, function lens before editing shared helpers,
`@featuretrace:notifications` on each file in the chain.

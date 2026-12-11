# NOT-11 Tell parents when homework is set

**Status (2026-12-11):** In review (branch `not/11-parent-homework`). Deferred earlier the same day; the owner then decided: "Yes, for Parents, they
should get a notification for the homework." Raised by AUD-ui-1 (PR #230), which tells each student once with
`HOMEWORK_ASSIGNED` (`app/api/v1/homework/route.ts`).

## Why
- Parents of younger students run homework at home: the child may not read the bell, and the parent finds out at
  the next session that work was missed.
- Parents already pay for the tutoring and see reports; knowing what was set (and when it's due) is the most
  frequent useful thing a parent could be told.

## Why it was deferred at first
- Parents are told about reports, badges and prizes, not each piece of work. One notice per homework could be
  noisy for a family with several children and weekly homework.
- It is worth deciding together with a parent notification setting (on/off, or a weekly summary), which doesn't
  exist yet, and with email (NOT-7, after SMTP at go-live).

## Decided (owner, 2026-12-11)
1. Every homework, all ages, one notice per child per assignment. No weekly summary.
2. Overdue reminder: later (needs a job, OPS-2 timers).
3. Per-parent opt-out: later (no parent notification settings exist yet).

## Later
- Overdue reminder to the parent when homework isn't handed in by the due day (a timer job).
- A parent setting to turn homework notices off, or get a weekly summary instead.
- A parent homework view: today the link is `/dashboard/parent` (the overview shows the term's homework count for the
  chosen child); there is no parent homework page, and the child shown is the one picked in the header, not the one named.

## What and how
- New template `CHILD_HOMEWORK_ASSIGNED` in `lib/notifications.ts` (informational, LOW): "<tutor> set <title> (and
  N more) for <child>. It's due <day>." Link: `/dashboard/parent` (no parent homework page exists yet). Icon `NotebookPen` in `components/notification-icons.ts`. Classify it in this folder's README
  (informational, never settles).
- Sent from the same place as the student notice in `POST /api/v1/homework`, with `notifyAll()` from
  `lib/notifications-db.ts`, once per parent per assignment batch (a parent with two children in the same batch gets
  one per child). The parent is `User.parentId` of the student; skip students with no parent and deactivated parents.
- Never fail the assignment because the notice failed (the helpers already catch their own errors).
- Seed: none; the seed's homework comes through the same function, so parents' bells fill from the data (NOT-10).

## Tests (write first)
- pos: assigning to a student with a parent → one notice for the parent naming the child, due day in centre time.
- neg: student with no parent → no parent notice and no error; deactivated parent → none.
- edge: two children of one parent in one batch → two notices (one per child); 10 exercises → one notice ("and 9 more").

# NOT-11 Tell parents when homework is set (deferred)

**Status (2026-12-11):** Deferred by the owner: "no parent notice for now". Raised by AUD-ui-1 (PR #230), which tells
each student once with `HOMEWORK_ASSIGNED` (`app/api/v1/homework/route.ts`).

## Why
- Parents of younger students run homework at home: the child may not read the bell, and the parent finds out at
  the next session that work was missed.
- Parents already pay for the tutoring and see reports; knowing what was set (and when it's due) is the most
  frequent useful thing a parent could be told.

## Why not now
- Parents are told about reports, badges and prizes, not each piece of work. One notice per homework could be
  noisy for a family with several children and weekly homework.
- It is worth deciding together with a parent notification setting (on/off, or a weekly summary), which doesn't
  exist yet, and with email (NOT-7, after SMTP at go-live).

## Decide before building
1. Every homework, only for students under an age band (e.g. 5–8 and 9–13), or a weekly summary instead?
2. Should parents be told when homework is overdue (not handed in by the due day)? That needs a job (OPS-2 timers).
3. Per-parent opt-out?

## What and how
- New template `CHILD_HOMEWORK_ASSIGNED` in `lib/notifications.ts` (informational, LOW): "<tutor> set <title> (and
  N more) for <child>. It's due <day>." Link: the parent's child view (`/dashboard/parent`; a homework section if
  one is built). Icon `NotebookPen` in `components/notification-icons.ts`. Classify it in this folder's README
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

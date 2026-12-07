# TODAY-3: Live sessions end on time (PR #100, done; cron to install)

**Goal**: a LIVE session no tutor closed stops being live once its time is up, so Home, the sidebar's "Live session",
students' live link and help requests move on.

**Scope**: `lib/tutoring/session-expiry.ts` (isExpired, closeExpiredSessions, closeExpiredThrottled), `proxy.ts`,
`scripts/closeExpiredSessions.ts` (`npm run job:closeExpiredSessions`), labels and `upNext` in `lib/tutoring/my-day.ts`.

**Acceptance**
- End = endTime, else start + duration, else start + 60 min; closes at end + 15 min grace (LIVE → COMPLETED)
- The update re-checks LIVE (a tutor's End or Cancel in between wins); not audited, like the other scheduled jobs
- proxy.ts runs it before pages and API routes, once a minute per process, never throwing; cron every 5 min covers quiet periods
- "Due now · not started" while a scheduled session's time is running; "Ended · not started" after

**Tests** (`tests/api/session-expiry.test.ts`)
- Negative: SCHEDULED and COMPLETED never expire; nothing to close → no write; a DB error doesn't throw
- Positive: expired session closed in the given centre; job closes every centre; throttle runs once a minute
- Edge: within the grace still live; end from duration or the 60 min default; a due-not-started session stays in Up next

**Open**: install the cron entry on the server: `*/5 * * * * cd /home/gagneet/lms && npm run job:closeExpiredSessions`
(none of the existing jobs are in the crontab either).

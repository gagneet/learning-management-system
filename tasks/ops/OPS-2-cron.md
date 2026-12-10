# OPS-2 Scheduled jobs on the server

**Status (2026-12-10):** Todo. The owner installs it (`crontab -e` as the user that runs PM2). Checked 2026-12-10: the
crontab has no `job:` entries.

The server runs in UTC and Debian's cron has no `CRON_TZ`, so the Sydney times in CLAUDE.md are written in UTC
(AEDT, UTC+11; in winter, AEST, each job runs an hour earlier in Sydney, which is fine for all of them):

```cron
*/5 * * * * cd /home/gagneet/lms && npm run -s job:closeExpiredSessions >> logs/cron.log 2>&1
0 14 * * *  cd /home/gagneet/lms && npm run -s job:escalateTickets >> logs/cron.log 2>&1
0 15 * * *  cd /home/gagneet/lms && npm run -s job:generateCatchups >> logs/cron.log 2>&1
0 16 * * *  cd /home/gagneet/lms && npm run -s job:updateOverdueCatchups >> logs/cron.log 2>&1
0 21 * * *  cd /home/gagneet/lms && npm run -s job:remindUnresolvedSessions >> logs/cron.log 2>&1
```

Notes
- The jobs read `.env` (the production database), which is what they are for.
- `proxy.ts` already closes expired sessions once a minute per process; the 5-minute job covers quiet periods.
- A deploy runs `npm ci`, which empties `node_modules` for a minute: a job firing then fails once and runs again next time.

## Check
After a day: `tail logs/cron.log` shows each job ran; no LIVE session older than end + 15 minutes.

# OPS-2 Scheduled jobs on the server

**Status (2026-12-11):** Built as systemd timers (not cron); the owner installs them once with sudo.

## How
- Units in `deploy/systemd/`: `lms-job@.service` runs `scripts/<name>.ts` with tsx as `gagneet` in `/home/gagneet/lms`
  (reads `.env` like `npm run job:*`); one `lms-job-<name>.timer` per job. Times are in `Australia/Sydney` in the
  timer itself, so daylight saving needs no change. Daily timers are `Persistent=true`: a run missed while the server
  was off happens at the next boot.

| Timer | When |
|---|---|
| `lms-job-closeExpiredSessions.timer` | every 5 minutes |
| `lms-job-escalateTickets.timer` | 01:00 Sydney |
| `lms-job-generateCatchups.timer` | 02:00 Sydney |
| `lms-job-updateOverdueCatchups.timer` | 03:00 Sydney |
| `lms-job-remindUnresolvedSessions.timer` | 08:00 Sydney |

- `scripts/jobs.sh`: `sudo scripts/jobs.sh install` (once; again after a timer file changes), `sudo scripts/jobs.sh start|stop`,
  `scripts/jobs.sh status`, `scripts/jobs.sh logs`, `sudo scripts/jobs.sh run <name>`, `sudo scripts/jobs.sh uninstall`.
- `~/ubuntu-serverctl.sh`: `UNITS[lms]="lms-job-*.timer"`, so `sudo ~/ubuntu-serverctl.sh start|stop lms --apply` starts or
  stops the timers with the app, and `monitor` flags a timer left on for a stopped project.

## Notes
- `proxy.ts` already closes expired sessions once a minute per process; the 5-minute job covers quiet periods.
- A deploy runs `npm ci`, which empties `node_modules` for a minute: a job firing then fails once and runs again next time.

## Check
`scripts/jobs.sh status` lists five timers with a next run; after a day `scripts/jobs.sh logs` shows each job ran.

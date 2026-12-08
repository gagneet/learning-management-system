// @featuretrace:session-expiry — Cron job (every 5 min): close LIVE sessions past end + grace in every centre.
// Layer: script
// Data flow: cron → closeExpiredSessions() → Session LIVE → COMPLETED (global: every centre)
// Related: lib/tutoring/session-expiry.ts
/**
 * Close LIVE sessions whose time (plus a 15 min grace) is up: LIVE → COMPLETED, every centre.
 * Pages also close their own centre's on load (AppShell); this catches centres nobody has opened.
 *
 * Schedule: every 5 minutes — `npm run job:closeExpiredSessions`
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { closeExpiredSessions, closeHelpForEndedSessions } from "../lib/tutoring/session-expiry";

if (import.meta.url === `file://${process.argv[1]}`) {
  closeExpiredSessions()
    .then((ids) => console.log(`Expired sessions closed: ${ids.length}`))
    .then(() => closeHelpForEndedSessions())
    .then((n) => console.log(`Help requests closed on ended sessions: ${n}`))
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

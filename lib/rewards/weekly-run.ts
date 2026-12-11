// @featuretrace:rewards — Week boundaries shared by group goals (the student weekly run itself lives in lib/student-home.ts).
// Layer: domain
// Data flow: an instant + the centre's IANA zone → that centre's Monday-to-Sunday week (centre-scoped)
// Related: lib/rewards/load.ts
//          app/api/v1/group-goals/route.ts
// Tests: tests/api/group-goals.test.ts
import { zonedParts, zonedTimeToUtc } from "@/lib/academic/timezone";

/**
 * The centre's week (Monday to Sunday in its zone) containing `d`. `key` is that Monday's date at 00:00 UTC, the value
 * stored in `GroupGoal.weekStart`; `from` is Monday 00:00 in the centre's zone (count work from here); `daysLeft` after today.
 */
export function centreWeek(d: Date, timeZone: string): { key: Date; from: Date; daysLeft: number } {
  const p = zonedParts(d, timeZone);
  const dow = (new Date(Date.UTC(p.year, p.month, p.day)).getUTCDay() + 6) % 7; // Monday = 0
  return {
    key: new Date(Date.UTC(p.year, p.month, p.day - dow)),
    from: zonedTimeToUtc(p.year, p.month, p.day - dow, 0, 0, timeZone),
    daysLeft: 6 - dow,
  };
}

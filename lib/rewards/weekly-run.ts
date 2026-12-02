// @featuretrace:rewards — Week boundaries shared by group goals (the student weekly run itself lives in lib/student-home.ts).
// Layer: domain
// Related: lib/rewards/load.ts
//          app/api/v1/group-goals/route.ts
// Tests: tests/api/rewards-mastery.test.ts

/** Monday 00:00 UTC of the week containing `d`. */
export function weekStart(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x;
}

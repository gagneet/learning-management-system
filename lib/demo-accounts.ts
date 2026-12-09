// @featuretrace:demo-logins — The seeded demo accounts offered on /login, shown only when DEMO_LOGINS allows it.
// Layer: domain
// Server-rendered: the list reaches the browser only when enabled.
// Data flow: app/login/page.tsx (server) → demoAccounts(process.env) → LoginForm "Try a demo account" (global)
// Related: prisma/seed.ts, prisma/seed-demo-extras.ts, tests/helpers/login.ts
// Tests: tests/api/demo-accounts.test.ts, tests/login.spec.ts

export interface DemoAccount {
  label: string;
  email: string;
  password: string;
}

const ACCOUNTS: DemoAccount[] = [
  { label: "Student", email: "student@lms.com", password: "student123" },
  { label: "Student, 5–8", email: "student.young@lms.com", password: "student123" },
  { label: "Student, 9–13", email: "student.middle@lms.com", password: "student123" },
  { label: "Student, 14+", email: "student.teen@lms.com", password: "student123" },
  { label: "Teacher", email: "teacher@lms.com", password: "teacher123" },
  { label: "Teacher Mathematics", email: "teacher.maths@lms.com", password: "teacher123" },
  { label: "Teacher English", email: "teacher.english@lms.com", password: "teacher123" },
  { label: "Assessor", email: "assessor@lms.com", password: "admin123" },
  { label: "Parent", email: "parent1@lms.com", password: "admin123" },
  { label: "Supervisor", email: "supervisor@lms.com", password: "admin123" },
  { label: "Admin", email: "admin@lms.com", password: "admin123" },
];

/**
 * DEMO_LOGINS="true" shows the list; "false" hides it. Unset: shown in development, hidden in production,
 * so a production build never offers (or ships) seeded passwords unless someone opts in.
 */
export function demoLoginsEnabled(env: { DEMO_LOGINS?: string; NODE_ENV?: string }): boolean {
  const flag = env.DEMO_LOGINS?.trim().toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return env.NODE_ENV !== "production";
}

export function demoAccounts(env: { DEMO_LOGINS?: string; NODE_ENV?: string }): DemoAccount[] {
  return demoLoginsEnabled(env) ? ACCOUNTS : [];
}

// @featuretrace:wayfinding — Breadcrumb trail and back target for every page, derived from one route map.
// Layer: domain
// Data flow: usePathname + session role + page-supplied record names → crumbsFor → Wayfinding (header strip) (global)
// backFor: no Back pill on the exercise / level-lesson players, which have their own Exit (WF-13)
// Related: components/navigation/Wayfinding.tsx
//          components/navigation/PageCrumb.tsx
//          components/Header.tsx
// Tests: tests/api/navigation.test.ts

export interface Crumb {
  label: string;
  href: string;
  /** True when the path isn't in ROUTES and the label was made from the URL. */
  guessed?: boolean;
}

/** Where each role's "Home" is. */
export function roleHome(role: string | undefined): string {
  switch (role) {
    case "STUDENT":
      return "/dashboard/student";
    case "TEACHER":
      return "/dashboard/tutor";
    case "ASSESSOR":
      return "/dashboard/assessor";
    case "PARENT":
      return "/dashboard/parent";
    case "CENTER_ADMIN":
    case "CENTER_SUPERVISOR":
    case "FINANCE_ADMIN":
      return "/dashboard/supervisor";
    case "SUPER_ADMIN":
      return "/dashboard";
    default:
      return "/";
  }
}

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  CENTER_ADMIN: "Centre Admin",
  CENTER_SUPERVISOR: "Supervisor",
  FINANCE_ADMIN: "Finance",
  TEACHER: "Tutor",
  ASSESSOR: "Assessor",
  PARENT: "Parent",
  STUDENT: "Student",
};

/** The role as people say it (shown on the account badge). */
export const roleLabel = (role: string): string => ROLE_LABEL[role] ?? role.replace(/_/g, " ").toLowerCase();

/** Section roots: each is someone's dashboard, so all of them collapse into the viewer's own "Home". */
const SECTION_ROOTS = new Set(["/", "/dashboard", "/dashboard/student", "/dashboard/tutor", "/dashboard/assessor", "/dashboard/parent", "/dashboard/supervisor", "/admin"]);

interface Route {
  label: string;
  /** Pattern of the parent page when it isn't simply the folder above (that folder has no page, or the flow differs). */
  parent?: string;
}

/**
 * Every page's crumb label. Labels match the dashboard action cards, so the words people click are
 * the words they see in the trail. `[param]` segments are records; pages name them with <PageCrumb>.
 */
const ROUTES: Record<string, Route> = {
  // Shared
  "/courses": { label: "Courses" },
  "/courses/[slug]": { label: "Course" },
  "/courses/[slug]/lessons/[lessonId]": { label: "Lesson", parent: "/courses/[slug]" },
  "/support": { label: "Support" },
  "/docs": { label: "Documentation" },
  "/dashboard/profile": { label: "My Profile" },
  "/dashboard/settings": { label: "Settings" },

  // Student
  "/dashboard/student/sessions": { label: "My Sessions" },
  "/dashboard/student/session/[sessionId]": { label: "Session", parent: "/dashboard/student/sessions" },
  "/dashboard/student/homework": { label: "Homework" },
  "/dashboard/student/exercises/[id]": { label: "Exercise", parent: "/dashboard/student/homework" },
  "/dashboard/student/lessons/[lessonId]": { label: "Lesson", parent: "/dashboard/student/assessment" },
  "/dashboard/student/help": { label: "Request Help" },
  "/dashboard/student/help/[id]": { label: "Help Request" },
  "/dashboard/student/goals": { label: "My Goals" },
  "/dashboard/student/catchups": { label: "Catch-ups" },
  "/dashboard/student/catchups/[id]": { label: "Catch-up" },
  "/dashboard/student/assessment": { label: "My Assessment" },
  "/dashboard/student/assessment/[placementId]/lesson/[lessonId]": { label: "Lesson", parent: "/dashboard/student/assessment" },
  "/dashboard/student/gamification": { label: "My Achievements" },
  "/dashboard/student/awards": { label: "Awards", parent: "/dashboard/student/gamification" },

  // Tutor (Home is the workload dashboard; my-day is today's run-sheet)
  "/dashboard/tutor/my-day": { label: "Today's Sessions" },
  "/dashboard/tutor/help": { label: "Help Requests" },
  "/dashboard/tutor/help/[id]": { label: "Help Request", parent: "/dashboard/tutor/help" },
  "/dashboard/tutor/planner": { label: "Plan Session" },
  "/dashboard/tutor/lessons": { label: "Lesson Builder" },
  "/dashboard/tutor/students": { label: "My Students" },
  "/dashboard/tutor/students/[studentId]": { label: "Student" },
  "/dashboard/tutor/students/[studentId]/assessment": { label: "Assessment" },
  "/dashboard/tutor/students/[studentId]/assessment/report": { label: "Report" },
  "/dashboard/tutor/students/[studentId]/promote": { label: "Promote" },
  "/dashboard/tutor/students/[studentId]/checks": { label: "Checks" },
  "/dashboard/tutor/marking": { label: "Marking Queue" },
  "/dashboard/tutor/homework": { label: "Homework" },
  "/dashboard/tutor/homework/new": { label: "Assign homework", parent: "/dashboard/tutor/homework" },
  "/dashboard/tutor/homework/[id]": { label: "Homework", parent: "/dashboard/tutor/marking" },
  "/dashboard/tutor/sessions": { label: "All Sessions" },
  "/dashboard/tutor/sessions/[id]": { label: "Session" },
  "/dashboard/tutor/sessions/[id]/live": { label: "Tutor console" },
  "/dashboard/tutor/sessions/[id]/video": { label: "Video" },
  "/dashboard/tutor/sessions/[id]/labels": { label: "Paper labels" },
  "/dashboard/tutor/attendance/[sessionId]": { label: "Attendance", parent: "/dashboard/tutor/sessions/[sessionId]" },
  "/dashboard/tutor/history": { label: "Session History" },
  "/dashboard/tutor/content-library": { label: "Content Library" },
  "/dashboard/tutor/courses": { label: "My Courses" },
  "/dashboard/tutor/resources": { label: "Resources" },
  "/dashboard/tutor/resources/assessments": { label: "Assessment Tools" },
  "/dashboard/tutor/resources/templates": { label: "Lesson Templates" },
  "/dashboard/tutor/skill-map": { label: "Skill Map" },
  "/dashboard/tutor/assessment": { label: "Assessment Grid" },
  "/dashboard/tutor/assessments/create": { label: "Create Assessment" },
  "/dashboard/tutor/catchups": { label: "Catch-up Packages" },
  "/dashboard/tutor/catchups/[id]": { label: "Catch-up" },
  "/dashboard/tutor/tickets": { label: "Support Tickets" },
  "/dashboard/tutor/rewards": { label: "Rewards to hand out" },
  "/dashboard/tutor/tickets/[id]": { label: "Ticket" },

  // Assessor (home: the marking queue)
  "/dashboard/assessor/promotions": { label: "Promotion tests" },
  "/dashboard/assessor/moderation": { label: "Moderation" },
  "/dashboard/assessor/rubrics": { label: "Rubrics" },
  "/dashboard/assessor/turnaround": { label: "My turnaround" },

  // Parent
  "/dashboard/parent/sessions": { label: "Sessions" },
  "/dashboard/parent/sessions/[id]": { label: "Session", parent: "/dashboard/parent/sessions" },
  "/dashboard/parent/reports/[id]": { label: "Session report", parent: "/dashboard/parent/sessions" },
  "/dashboard/parent/payments": { label: "Payments" },
  "/dashboard/parent/payments/[id]": { label: "Invoice", parent: "/dashboard/parent/payments" },
  "/dashboard/parent/permissions": { label: "Permissions" },
  "/dashboard/parent/assessment": { label: "Year Levels & Progress" },
  "/dashboard/parent/tickets": { label: "Support Tickets" },
  "/dashboard/parent/tickets/[id]": { label: "Ticket" },

  // Centre (supervisor, centre admin, finance)
  "/dashboard/supervisor/today": { label: "Today in the centre" },
  "/dashboard/supervisor/reports": { label: "Session reports" },
  "/dashboard/supervisor/rewards": { label: "Rewards to hand out" },
  "/dashboard/supervisor/rewards/catalogue": { label: "Prize catalogue", parent: "/dashboard/supervisor/rewards" },
  "/dashboard/supervisor/fees": { label: "Fees & Invoices" },
  "/dashboard/supervisor/help": { label: "Help Requests" },
  "/dashboard/supervisor/help/[id]": { label: "Help Request", parent: "/dashboard/supervisor/help" },
  "/dashboard/supervisor/fees/invoices/[id]": { label: "Invoice", parent: "/dashboard/supervisor/fees" },
  "/dashboard/supervisor/transactions": { label: "Transactions" },
  "/dashboard/supervisor/governance/approvals": { label: "Approvals" },
  "/dashboard/supervisor/governance/audit": { label: "Audit Log" },
  "/dashboard/supervisor/tickets": { label: "Support Tickets" },
  "/dashboard/supervisor/tickets/[id]": { label: "Ticket" },
  "/dashboard/supervisor/class-assessment": { label: "Class Assessment" },
  "/dashboard/supervisor/class-assessment/[classId]": { label: "Class" },
  "/dashboard/supervisor/assessment-analytics": { label: "Assessment Analytics" },
  "/dashboard/supervisor/assessment-kpis": { label: "Assessment KPIs" },
  "/dashboard/supervisor/assessment-risk": { label: "Students at Risk" },

  "/dashboard/tutor/lessons/[lessonId]/suggest": { label: "Suggest a change" },
  "/dashboard/tutor/suggestions": { label: "My suggestions" },

  // Admin
  "/admin/users": { label: "Users" },
  "/admin/users/families/new": { label: "Add Family", parent: "/admin/users" },
  "/admin/users/staff/new": { label: "Add Staff", parent: "/admin/users" },
  "/admin/users/[id]": { label: "Person", parent: "/admin/users" },
  "/admin/login-logs": { label: "Admin Login Logs" },
  "/admin/enquiries": { label: "Enquiries" },
  "/admin/analytics": { label: "System Analytics" },
  "/admin/courses": { label: "All Courses" },
  "/admin/settings": { label: "Centre Settings" },
  "/admin/skill-map": { label: "Skill Map" },
  "/admin/classes": { label: "Classes" },
  "/admin/classes/create": { label: "New Class" },
  "/admin/classes/[id]/edit": { label: "Edit Class", parent: "/admin/classes" },
  "/admin/classes/[id]/schedule": { label: "Schedule", parent: "/admin/classes" },
  "/admin/assessments": { label: "Assessment Levels" },
  "/admin/assessments/[levelId]": { label: "Level" },
  "/admin/assessments/[levelId]/lessons/new": { label: "New lesson", parent: "/admin/assessments/[levelId]" },
  "/admin/assessments/[levelId]/lessons/[lessonId]": { label: "Lesson", parent: "/admin/assessments/[levelId]" },
};

const PATTERNS = Object.keys(ROUTES).map((p) => ({ pattern: p, parts: p.split("/") }));

const parts = (path: string): string[] => (path === "/" ? [""] : path.replace(/\/+$/, "").split("/"));

/** The registered pattern for a concrete path, plus the values of its [params]. */
function match(path: string): { pattern: string; params: Record<string, string> } | null {
  const segs = parts(path);
  for (const { pattern, parts: p } of PATTERNS) {
    if (p.length !== segs.length) continue;
    const params: Record<string, string> = {};
    if (p.every((part, i) => (part.startsWith("[") ? ((params[part.slice(1, -1)] = segs[i]), true) : part === segs[i]))) {
      return { pattern, params };
    }
  }
  return null;
}

/**
 * Fill a pattern's [params] by name. A name the child doesn't have (e.g. [id] vs [sessionId]) takes the
 * next value no other slot claimed by name, so a value is never used twice or swapped into a named slot.
 */
function fill(pattern: string, params: Record<string, string>): string {
  const names = [...pattern.matchAll(/\[(\w+)\]/g)].map((m) => m[1]);
  const unclaimed = Object.keys(params).filter((k) => !names.includes(k)).map((k) => params[k]);
  return pattern.replace(/\[(\w+)\]/g, (_, name: string) => params[name] ?? unclaimed.shift() ?? name);
}

const humanise = (seg: string): string => {
  const s = decodeURIComponent(seg).replace(/[-_]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
};

/**
 * The trail for a page: Home (the viewer's dashboard) first, the page itself last.
 * `names` maps a concrete href to a record's real name (from <PageCrumb>), replacing the generic noun.
 */
export function crumbsFor(pathname: string, role: string | undefined, names: Record<string, string>): Crumb[] {
  const home: Crumb = { label: "Home", href: roleHome(role) };
  const trail: Crumb[] = [];
  let path: string | null = pathname.replace(/\/+$/, "") || "/";
  const seen = new Set<string>();

  while (path && !SECTION_ROOTS.has(path) && !seen.has(path)) {
    seen.add(path);
    const m = match(path);
    if (m) {
      trail.unshift({ label: names[path] ?? ROUTES[m.pattern].label, href: path });
      const parent = ROUTES[m.pattern].parent;
      path = parent ? fill(parent, m.params) : parentOf(path);
    } else {
      // Unknown page: name it from the URL so the trail still reads, and keep walking up.
      trail.unshift({ label: names[path] ?? humanise(path.split("/").pop() ?? ""), href: path, guessed: true });
      path = parentOf(path);
    }
    // Skip folders that have no page of their own (e.g. /dashboard/tutor/attendance).
    while (path && !SECTION_ROOTS.has(path) && !match(path)) path = parentOf(path);
  }
  // R2-12: the student profile is shared; above it, a centre leader's "My Students" (a tutor-only page) is their student list.
  const leader = role === "CENTER_ADMIN" || role === "CENTER_SUPERVISOR" || role === "SUPER_ADMIN";
  return [home, ...trail.map((c, i) => (leader && i < trail.length - 1 && c.href === "/dashboard/tutor/students" ? LEADER_STUDENTS : c))];
}

const LEADER_STUDENTS: Crumb = { label: "Students", href: "/admin/users?role=STUDENT" };

function parentOf(path: string): string | null {
  const i = path.lastIndexOf("/");
  return i <= 0 ? "/" : path.slice(0, i);
}

/** Players with their own Exit button (exercise, level lesson): the shell adds no second way out beside it (WF-13). */
const OWN_EXIT = [/^\/dashboard\/student\/exercises\/[^/]+$/, /^\/dashboard\/student\/assessment\/[^/]+\/lesson\/[^/]+$/];

/** The named back action: the crumb before the current page, or null on Home and on pages with their own exit. */
export function backFor(crumbs: Crumb[]): { label: string; href: string } | null {
  if (crumbs.length < 2) return null;
  if (OWN_EXIT.some((re) => re.test(crumbs[crumbs.length - 1].href))) return null;
  const { label, href } = crumbs[crumbs.length - 2];
  return { label, href };
}

// @featuretrace:app-shell — Which frame wraps a signed-in page, and how a long trail folds up.
// Layer: domain
export type ShellKind = "staff" | "parent" | "young" | "middle" | "teen";

/** Staff (incl. Assessor) get sidebar + top bar; parents a top nav; students the shell of their age tier. */
export function shellFor(role: string | undefined, tier?: "tier1" | "tier2" | "tier3"): ShellKind {
  if (role === "PARENT") return "parent";
  if (role === "STUDENT") return tier === "tier1" ? "young" : tier === "tier2" ? "middle" : "teen";
  return "staff";
}

/** With 5+ crumbs, keep Home, the parent and the current page; the middle goes into a "…" menu. */
export function collapseCrumbs(crumbs: Crumb[]): { head: Crumb[]; hidden: Crumb[]; tail: Crumb[] } {
  if (crumbs.length < 5) return { head: crumbs, hidden: [], tail: [] };
  return { head: crumbs.slice(0, 1), hidden: crumbs.slice(1, -2), tail: crumbs.slice(-2) };
}

// @featuretrace:wayfinding — Role action cards; getShortcutsForRole picks the header shortcuts from them (same titles).
// Layer: frontend
// Data flow: role → getActionCardsForRole (dashboards) / getShortcutsForRole (Header) (global)
// Related: components/Header.tsx
// Tests: tests/api/navigation.test.ts, tests/api/wf13-polish.test.ts (super admin settings card)
import {
  ShieldCheck,
  BookOpen,
  Calendar,
  Trophy,
  FileText,
  MessageCircle,
  Target,
  ClipboardList,
  Inbox,
  Users,
  PlusCircle,
  BarChart3,
  DollarSign,
  Settings,
  Building2,
  GraduationCap,
  Award,
  CalendarPlus,
  BookMarked,
  CalendarDays,
  History,
  Library,
  ClipboardCheck,
  PackageOpen,
  LayoutList,
  Video,
  Ticket,
  Grid3x3,
  TrendingUp,
  LineChart,
  Gauge,
  Scale,
  Timer,
  Map as MapIcon,
  Gift,
  NotebookPen,
} from "lucide-react";
import { Role } from "@prisma/client";
import { ActionCard } from "../ActionCardsSection";
import { createElement, isValidElement, type ComponentType } from "react";
import { Home } from "lucide-react";
import { roleHome } from "@/lib/navigation";

interface ActionContext {
  todaySessionsCount?: number;
  pendingLessonsCount?: number;
  gamificationLevel?: number;
  markingQueueCount?: number;
  helpRequestsCount?: number;
  pendingTransactionsCount?: number;
  activeStudentsCount?: number;
}

/**
 * Get action cards for a specific user role
 * @param role - User role from Prisma schema
 * @param context - Dynamic context for badges (counts, levels, etc.)
 * @returns Array of action cards for the role
 */
export function getActionCardsForRole(
  role: Role,
  context: ActionContext = {}
): ActionCard[] {
  switch (role) {
    case "STUDENT":
      return [
        {
          title: "Browse Courses",
          description: "Explore and enroll in new courses",
          icon: createElement(BookOpen, { className: "w-6 h-6" }),
          href: "/courses",
        },
        {
          title: "My Sessions",
          description: "View upcoming live sessions",
          icon: createElement(Calendar, { className: "w-6 h-6" }),
          href: "/dashboard/student/sessions",
          badge: context.todaySessionsCount
            ? `Today: ${context.todaySessionsCount}`
            : undefined,
        },
        {
          title: "My Achievements",
          description: "View badges and leaderboard",
          icon: createElement(Trophy, { className: "w-6 h-6" }),
          href: "/dashboard/student/gamification",
          badge: context.gamificationLevel
            ? `Level ${context.gamificationLevel}`
            : undefined,
        },
        {
          title: "Homework",
          description: "Complete pending assignments",
          icon: createElement(FileText, { className: "w-6 h-6" }),
          href: "/dashboard/student/homework",
          badge: context.pendingLessonsCount
            ? `${context.pendingLessonsCount} pending`
            : undefined,
        },
        {
          title: "Request Help",
          description: "Get assistance from a tutor",
          icon: createElement(MessageCircle, { className: "w-6 h-6" }),
          href: "/dashboard/student/help",
        },
        {
          title: "My Goals",
          description: "Track your learning goals",
          icon: createElement(Target, { className: "w-6 h-6" }),
          href: "/dashboard/student/goals",
        },
        {
          title: "Catch-ups",
          description: "Review missed session materials",
          icon: createElement(PackageOpen, { className: "w-6 h-6" }),
          href: "/dashboard/student/catchups",
        },
        {
          title: "My Assessment",
          description: "View assessment levels and progress",
          icon: createElement(TrendingUp, { className: "w-6 h-6" }),
          href: "/dashboard/student/assessment",
        },
      ];

    case "TEACHER":
      return [
        // Home (/dashboard/tutor) is the workload dashboard; this is the run-sheet for today's sessions.
        {
          title: "Today's Sessions",
          description: "Run-sheet: who's coming, plans, labels, registers",
          icon: createElement(CalendarDays, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/my-day",
        },
        {
          title: "Plan Session",
          description: "Create a new session plan",
          icon: createElement(CalendarPlus, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/planner",
        },
        {
          title: "Lesson Builder",
          description: "Author lesson plans and math formulas",
          icon: createElement(LayoutList, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/lessons",
        },
        {
          title: "My Students",
          description: "View and manage students",
          icon: createElement(Users, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/students",
          badge: context.activeStudentsCount
            ? `${context.activeStudentsCount} active`
            : undefined,
        },
        {
          title: "Marking Queue",
          description: "Grade pending submissions",
          icon: createElement(ClipboardList, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/marking",
          badge: context.markingQueueCount
            ? `${context.markingQueueCount} pending`
            : undefined,
        },
        {
          // AUD-ui-1: set homework; handed-in work opens for marking
          title: "Homework",
          description: "Set homework and see who has handed it in",
          icon: createElement(NotebookPen, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/homework",
        },
        {
          title: "Help Requests",
          description: "Students waiting for help, and past requests",
          icon: createElement(MessageCircle, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/help",
        },
        {
          // AUD-ui-2b: tutors hand out prizes too (owner, 2026-12-11)
          title: "Rewards to hand out",
          description: "Hand out the prizes students chose, or turn them down",
          icon: createElement(Gift, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/rewards",
        },
        {
          title: "All Sessions",
          description: "View all scheduled sessions",
          icon: createElement(Calendar, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/sessions",
        },
        {
          title: "Session History",
          description: "View past session records",
          icon: createElement(History, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/history",
        },
        {
          title: "Content Library",
          description: "Manage teaching materials",
          icon: createElement(Library, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/content-library",
        },
        {
          title: "Create Assessment",
          description: "Build assessment for students",
          icon: createElement(ClipboardCheck, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/assessments/create",
        },
        {
          title: "Catch-up Packages",
          description: "Manage student catch-up materials",
          icon: createElement(PackageOpen, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/catchups",
        },
        {
          title: "Support Tickets",
          description: "Submit and track IT or maintenance requests",
          icon: createElement(Ticket, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/tickets",
        },
        {
          title: "Assessment Grid",
          description: "View all students' assessment age levels",
          icon: createElement(Grid3x3, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/assessment",
        },
        {
          // OPS-7: was reachable only from Resources, which is not in the menu either
          title: "Skill Map",
          description: "Every step by subject and year, Quick Checks, Practice Sheets and printed tests",
          icon: createElement(MapIcon, { className: "w-6 h-6" }),
          href: "/dashboard/tutor/skill-map",
        },
        {
          title: "Class Assessment",
          description: "Compare assessment levels across a class",
          icon: createElement(Users, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/class-assessment",
        },
      ];

    case "CENTER_SUPERVISOR":
    case "CENTER_ADMIN":
      return [
        // Home is the centre's analytics; this is the run-sheet for today across every tutor and room.
        {
          title: "Today in the centre",
          description: "Every session today: tutors, rooms, registers, plans",
          icon: createElement(CalendarDays, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/today",
        },
        {
          title: "Session reports",
          description: "Read wrap-up reports and send them to families",
          icon: createElement(FileText, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/reports",
        },
        {
          // AUD-ui-2: prizes students chose with their points, waiting for the desk
          title: "Rewards to hand out",
          description: "Hand out the prizes students chose, or turn them down",
          icon: createElement(Gift, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/rewards",
        },
        {
          // AUD-ui-3: the prizes students can choose
          title: "Prize catalogue",
          description: "Add, edit and archive the prizes students choose",
          icon: createElement(Gift, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/rewards/catalogue",
        },
        {
          title: "Manage Users",
          description: "Add and edit staff/students",
          icon: createElement(Users, { className: "w-6 h-6" }),
          href: "/admin/users",
        },
        {
          title: "Assessment Analytics",
          description: "Age-band distribution and promotion stats",
          icon: createElement(LineChart, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/assessment-analytics",
        },
        {
          title: "Assessment KPIs",
          description: "Centre-wide KPIs: placements, promotions, risk",
          icon: createElement(Gauge, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/assessment-kpis",
        },
        {
          title: "Class Assessment",
          description: "View assessment levels across classes",
          icon: createElement(Users, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/class-assessment",
        },
        {
          title: "Assessment Risk",
          description: "Students stalled or overdue for promotion",
          icon: createElement(TrendingUp, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/assessment-risk",
        },
        {
          title: "Assessment Levels",
          description: "Manage age-band levels, lessons and promotion tests",
          icon: createElement(Grid3x3, { className: "w-6 h-6" }),
          href: "/admin/assessments",
        },
        {
          title: "Help Requests",
          description: "Every help request in the centre, with response times",
          icon: createElement(MessageCircle, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/help",
        },
        {
          title: "Support Tickets",
          description: "View and manage support requests",
          icon: createElement(Ticket, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/tickets",
        },
        {
          title: "Approvals",
          description: "Review pending approval requests",
          icon: createElement(ClipboardCheck, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/governance/approvals",
        },
        {
          title: "Audit Log",
          description: "Trace every privileged action",
          icon: createElement(History, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/governance/audit",
        },
        // Invoices need FINANCE_INVOICE_VIEW_ALL, which supervisors don't hold
        ...(role === "CENTER_ADMIN"
          ? [
            {
              title: "Admin Login Logs",
              description: "Review admin sign-in history",
              icon: createElement(ClipboardList, { className: "w-6 h-6" }),
              href: "/admin/login-logs",
            },
            {
              title: "Transactions",
              description: "View payment history",
              icon: createElement(FileText, { className: "w-6 h-6" }),
              href: "/dashboard/supervisor/transactions",
              badge: context.pendingTransactionsCount
                ? `${context.pendingTransactionsCount} pending refunds`
                : undefined,
            },
            {
              // OPS-7: the page lets a centre admin publish a course or move it back to draft
              title: "All Courses",
              description: "Publish courses or move them back to draft",
              icon: createElement(BookOpen, { className: "w-6 h-6" }),
              href: "/admin/courses",
            },
            {
              title: "Classes",
              description: "Manage class cohorts and schedules",
              icon: createElement(LayoutList, { className: "w-6 h-6" }),
              href: "/admin/classes",
            },
            {
              title: "Centre Settings",
              description: "Group size and lesson length",
              icon: createElement(Settings, { className: "w-6 h-6" }),
              href: "/admin/settings",
            },
            {
              title: "Fees & Invoices",
              description: "Fee plans, invoices and payments",
              icon: createElement(DollarSign, { className: "w-6 h-6" }),
              href: "/dashboard/supervisor/fees",
            },
            ]
          : []),
          ...(role === "CENTER_SUPERVISOR"
            ? [
                {
                  // WF-3: supervisors set their centre's reopen window and wrap-up expiry (the only section they see)
                  title: "Centre Settings",
                  description: "Reopening sessions and wrap-ups",
                  icon: createElement(Settings, { className: "w-6 h-6" }),
                  href: "/admin/settings",
                },
                {
                  // Supervisors see every course; publishing stays with centre admins (canPublish on the page)
                  title: "All Courses",
                  description: "See the centre's courses and their status",
                  icon: createElement(BookOpen, { className: "w-6 h-6" }),
                  href: "/admin/courses",
                },
              ]
            : []),
      ];

    case "FINANCE_ADMIN":
      return [
        {
          title: "Transactions",
          description: "Manage payments and refunds",
          icon: createElement(FileText, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/transactions",
          badge: context.pendingTransactionsCount
            ? `${context.pendingTransactionsCount} pending refunds`
            : undefined,
        },
        {
          title: "Fees & Invoices",
          description: "Fee plans, invoices and payments",
          icon: createElement(Users, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/fees",
        },
        {
          title: "Approvals",
          description: "Review pending approval requests",
          icon: createElement(ClipboardCheck, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/governance/approvals",
        },
        {
          title: "Audit Log",
          description: "Trace every privileged action",
          icon: createElement(History, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/governance/audit",
        },
        {
          title: "Support Tickets",
          description: "Billing questions and other requests",
          icon: createElement(Ticket, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/tickets",
        },
      ];

    case "SUPER_ADMIN":
      return [
        {
          // OPS-12: one centre at a time, picked on the page (home centre first).
          title: "Today in the centre",
          description: "Every session today in a centre you pick",
          icon: createElement(CalendarDays, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/today",
        },
        {
          title: "All Users",
          description: "Manage users across centres",
          icon: createElement(Users, { className: "w-6 h-6" }),
          href: "/admin/users",
        },
        {
          title: "System Analytics",
          description: "View platform-wide metrics",
          icon: createElement(BarChart3, { className: "w-6 h-6" }),
          href: "/admin/analytics",
        },
        {
          title: "Admin Login Logs",
          description: "Review admin sign-in history",
          icon: createElement(ClipboardList, { className: "w-6 h-6" }),
          href: "/admin/login-logs",
        },
        {
          // WEB-3: Book a demo requests from the public site
          title: "Enquiries",
          description: "Demo requests from parents and centres",
          icon: createElement(Inbox, { className: "w-6 h-6" }),
          href: "/admin/enquiries",
        },
        {
          title: "All Courses",
          description: "Browse courses across centres",
          icon: createElement(BookOpen, { className: "w-6 h-6" }),
          href: "/admin/courses",
        },
        {
          // WF-13: a super admin has no single centre; this page holds the organisation defaults and their home centre's settings
          title: "Settings",
          description: "Organisation defaults for all centres, and your home centre's settings",
          icon: createElement(Settings, { className: "w-6 h-6" }),
          href: "/admin/settings",
        },
        {
          title: "Classes",
          description: "Manage class cohorts across centres",
          icon: createElement(LayoutList, { className: "w-6 h-6" }),
          href: "/admin/classes",
        },
        {
          title: "Assessment Levels",
          description: "Manage age-band levels, lessons and promotion tests",
          icon: createElement(Grid3x3, { className: "w-6 h-6" }),
          href: "/admin/assessments",
        },
        {
          title: "Skill Map",
          description: "Edit the steps of the English and Mathematics curriculum",
          icon: createElement(Grid3x3, { className: "w-6 h-6" }),
          href: "/admin/skill-map",
        },
        {
          title: "Approvals",
          description: "Review pending approval requests",
          icon: createElement(ClipboardCheck, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/governance/approvals",
        },
        {
          title: "Audit Log",
          description: "Trace every privileged action",
          icon: createElement(History, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/governance/audit",
        },
        {
          title: "Fees & Invoices",
          description: "Fee plans, invoices and payments",
          icon: createElement(DollarSign, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/fees",
        },
        {
          title: "Support Tickets",
          description: "View and manage support requests",
          icon: createElement(Ticket, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/tickets",
        },
        {
          title: "Assessment Analytics",
          description: "Age-band distribution and promotion stats",
          icon: createElement(LineChart, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/assessment-analytics",
        },
        {
          title: "Assessment KPIs",
          description: "Placements, promotions and risk",
          icon: createElement(Gauge, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/assessment-kpis",
        },
        {
          title: "Class Assessment",
          description: "Assessment levels across classes",
          icon: createElement(Users, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/class-assessment",
        },
        {
          title: "Assessment Risk",
          description: "Students stalled or overdue for promotion",
          icon: createElement(TrendingUp, { className: "w-6 h-6" }),
          href: "/dashboard/supervisor/assessment-risk",
        },
      ];

    case "ASSESSOR":
      return [
        {
          title: "Promotion tests",
          description: "Promotion tests waiting to be marked",
          icon: createElement(TrendingUp, { className: "w-6 h-6" }),
          href: "/dashboard/assessor/promotions",
        },
        {
          title: "Moderation",
          description: "Marks sent for a second marker",
          icon: createElement(Scale, { className: "w-6 h-6" }),
          href: "/dashboard/assessor/moderation",
        },
        {
          title: "Rubrics",
          description: "The criteria each subject is marked against",
          icon: createElement(BookMarked, { className: "w-6 h-6" }),
          href: "/dashboard/assessor/rubrics",
        },
        {
          title: "My turnaround",
          description: "Hand-in to release times and 48 h SLA",
          icon: createElement(Timer, { className: "w-6 h-6" }),
          href: "/dashboard/assessor/turnaround",
        },
      ];

    case "PARENT":
      return [
        {
          title: "Sessions",
          description: "Upcoming and recent sessions; report an absence",
          icon: createElement(CalendarDays, { className: "w-6 h-6" }),
          href: "/dashboard/parent/sessions",
        },
        {
          title: "Payments",
          description: "View payment history",
          icon: createElement(DollarSign, { className: "w-6 h-6" }),
          href: "/dashboard/parent/payments",
        },
        {
          title: "Permissions",
          description: "Recordings and photos of your child's work",
          icon: createElement(ShieldCheck, { className: "w-6 h-6" }),
          href: "/dashboard/parent/permissions",
        },
        {
          title: "Support Tickets",
          description: "Submit and track support requests",
          icon: createElement(Ticket, { className: "w-6 h-6" }),
          href: "/dashboard/parent/tickets",
        },
        {
          title: "Year Levels & Progress",
          description: "View children's assessment age levels",
          icon: createElement(TrendingUp, { className: "w-6 h-6" }),
          href: "/dashboard/parent/assessment",
        },
      ];

    default:
      return [];
  }
}

/** Header shortcuts: each role's most-used destinations, in this order (a subset of its cards). */
const SHORTCUT_HREFS: Partial<Record<Role, string[]>> = {
  STUDENT: ["/dashboard/student/sessions", "/dashboard/student/homework", "/dashboard/student/goals", "/dashboard/student/help"],
  TEACHER: ["/dashboard/tutor/my-day", "/dashboard/tutor/students", "/dashboard/tutor/marking", "/dashboard/tutor/help"],
  PARENT: ["/dashboard/parent/sessions", "/dashboard/parent/assessment", "/dashboard/parent/payments", "/dashboard/parent/tickets"],
  CENTER_ADMIN: ["/dashboard/supervisor/today", "/admin/classes", "/dashboard/supervisor/class-assessment", "/dashboard/supervisor/governance/approvals"],
  CENTER_SUPERVISOR: ["/dashboard/supervisor/today", "/dashboard/supervisor/class-assessment", "/dashboard/supervisor/governance/approvals", "/dashboard/supervisor/tickets"],
  FINANCE_ADMIN: ["/dashboard/supervisor/fees", "/dashboard/supervisor/transactions", "/dashboard/supervisor/governance/approvals"],
  SUPER_ADMIN: ["/admin/users", "/admin/analytics", "/admin/classes", "/dashboard/supervisor/governance/approvals"],
  ASSESSOR: ["/dashboard/assessor/promotions", "/dashboard/assessor/moderation", "/dashboard/assessor/rubrics", "/dashboard/assessor/turnaround"],
};

/** Shortcut links for the header, titled exactly like the role's action cards. */
export function getShortcutsForRole(role: Role): { title: string; href: string }[] {
  const cards = getActionCardsForRole(role);
  return (SHORTCUT_HREFS[role] ?? []).flatMap((href) => {
    const card = cards.find((c) => c.href === href);
    return card ? [{ title: card.title, href }] : [];
  });
}

// @featuretrace:app-shell — Sidebar / tabs / rail items: Home, then the role's cards (same titles), shortcuts first.
// Layer: frontend
export interface NavItem {
  title: string;
  href: string;
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  /** One of the role's most-used destinations (listed first, never folded away). */
  primary: boolean;
  /** A short status pill after the title, e.g. "LIVE". */
  badge?: string;
}

/** Every destination for a role, in nav order: Home, the shortcuts, then the rest of its action cards. */
export function getNavForRole(role: Role): NavItem[] {
  const cards = getActionCardsForRole(role);
  const shortcuts = SHORTCUT_HREFS[role] ?? [];
  const iconOf = (node: unknown): NavItem["Icon"] =>
    isValidElement(node) && typeof node.type !== "string" ? (node.type as NavItem["Icon"]) : Home;
  const home: NavItem = { title: "Home", href: roleHome(role), Icon: Home, primary: true };
  const ordered = [
    ...shortcuts.flatMap((href) => cards.filter((c) => c.href === href)),
    ...cards.filter((c) => !shortcuts.includes(c.href)),
  ];
  const seen = new Set([home.href]);
  return [
    home,
    ...ordered.flatMap((c) => {
      if (seen.has(c.href)) return [];
      seen.add(c.href);
      return [{ title: c.title, href: c.href, Icon: iconOf(c.icon), primary: shortcuts.includes(c.href) }];
    }),
  ];
}

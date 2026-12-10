// @featuretrace:user-guides — GD-3: the first-visit tour for parents and students. Stops copied from the Markdown tours (same ids, same order).
// Layer: domain
// Data flow: docs/user-guides/roles/{parent,student}-tour.md (reference) → PARENT_TOUR / STUDENT_TOUR → tourFor(role, tier) → GuidedTour (global)
// Related: components/guides/GuidedTour.tsx
//          app/api/users/tour/route.ts
//          app/dashboard/student/layout.tsx
//          app/dashboard/parent/page.tsx
// Tests: tests/api/guided-tour.test.ts
import type { StudentTier } from "@/lib/student-band";

/**
 * Where a stop points. `page`: an element on the home page marked `data-tour="<stop id>"`; the stop is skipped when it is
 * missing (no child linked yet). `nav`: the shell's link to that page (falls back to a centred card when it is folded away).
 * `menu`: the whole main menu. None: a centred card.
 */
export type TourTarget = { page: true } | { nav: string } | { menu: true };

export interface TourStop {
  id: string;
  title: string;
  text: string;
  /** Ages 5–8: shorter, simpler words (read aloud). */
  young?: string;
  at?: TourTarget;
  /** Students: the bands that get this stop (default: all). */
  tiers?: StudentTier[];
}

const OLDER: StudentTier[] = ["tier2", "tier3"];

export const PARENT_TOUR: TourStop[] = [
  {
    id: "parent-1-invite",
    title: "Welcome to AetherLearn",
    text: "You have chosen your password and signed in. This short tour shows you around. Press Next, or Skip tour at any time.",
  },
  {
    id: "parent-2-overview",
    title: "Overview and your children",
    text: "The tabs across the top are Overview, Sessions, Year Levels & Progress, Payments, Support Tickets and Permissions. On a small screen, the last ones sit under More. With more than one child, press your child's name at the top right to switch.",
    at: { menu: true },
  },
  {
    id: "parent-3-permissions",
    title: "Permissions",
    text: "Choose whether sessions may be recorded and worksheets photographed, for each child. You can change it again at any time.",
    at: { nav: "/dashboard/parent/permissions" },
  },
  {
    id: "parent-4-progress",
    title: "How your child is going",
    text: "One card per subject: your child's Year level, the age-expected Year level, a tag (Ahead, On track or Extra support) and what comes next.",
    at: { page: true },
  },
  {
    id: "parent-5-next-session",
    title: "Next session",
    text: "The day and time (in the centre's time), place and tutor. Can't make it? Press Absent or late? and the tutor is told at once.",
    at: { page: true },
  },
  {
    id: "parent-6-sessions",
    title: "Sessions",
    text: "Upcoming sessions and the past four weeks, grouped by day, with attendance for each past session.",
    at: { nav: "/dashboard/parent/sessions" },
  },
  {
    id: "parent-7-session-report",
    title: "A session and its report",
    text: "Press the name of a past session to read the tutor's report: what they worked on, stars from the tutor and a note. Ask about this session sends the tutor a question.",
  },
  {
    id: "parent-8-levels",
    title: "Year levels and progress",
    text: "Each subject's Year level, lessons done, level changes and level tests, with the tutor's feedback for each lesson.",
    at: { nav: "/dashboard/parent/assessment" },
  },
  {
    id: "parent-9-payments",
    title: "Payments",
    text: "What is outstanding and when the next payment is due. Open an unpaid invoice and press Pay now to see how to pay.",
    at: { nav: "/dashboard/parent/payments" },
  },
];

export const STUDENT_TOUR: TourStop[] = [
  {
    id: "student-1-sign-in",
    title: "Welcome to AetherLearn",
    text: "You are signed in. This short tour shows you around. Press Next, or Skip tour at any time.",
    young: "Hi! Let's look around. Press Next.",
  },
  {
    id: "student-2-home",
    title: "Your Home",
    text: "Home shows what to work on now, what is next and how you are going. Come back here any time.",
    young: "This is your Home. Your steps for today are here. Press Start to begin.",
    at: { nav: "/dashboard/student" },
  },
  {
    id: "student-3-navigation",
    title: "Finding your way around",
    text: "The menu takes you to every page: your sessions, homework, goals and more. Your account menu has Reading & accessibility.",
    young: "These buttons take you to Home, Learn, Stars and Map.",
    at: { menu: true },
  },
  {
    id: "student-4-sessions",
    title: "Your lessons",
    text: "My Sessions lists your upcoming lessons by day. Online lessons get a join button five minutes before they start.",
    at: { nav: "/dashboard/student/sessions" },
    tiers: OLDER,
  },
  {
    id: "student-5-my-session",
    title: "Inside a lesson",
    text: "Open a lesson to see the step you are on, Today's plan, and a Stuck? box with an I need help button.",
    tiers: OLDER,
  },
  {
    id: "student-6-quick-check",
    title: "A Quick Check",
    text: "One question at a time. Press Check after each answer. Read aloud and Show a hint are there when you need them.",
    tiers: OLDER,
  },
  {
    id: "student-7-help",
    title: "Asking for help",
    text: "During a live lesson, press I need help and your tutor is told. You don't need to put your hand up.",
    young: "Stuck? Press Help. Your tutor will come.",
    at: { nav: "/dashboard/student/help" },
  },
  {
    id: "student-8-homework",
    title: "Homework",
    text: "To do and Marked. Each piece shows how far you are and when it is due. Marked work has your tutor's comments.",
    young: "Learn has your work to do.",
    at: { nav: "/dashboard/student/homework" },
  },
  {
    id: "student-9-progress",
    title: "Your progress",
    text: "My Assessment shows each subject, your level and how many lessons you have mastered. Press Next: lesson to see what comes next.",
    young: "Map shows how far you have come. Well done!",
    at: { nav: "/dashboard/student/assessment" },
  },
];

/** The tour for this person, or null: staff get no tour. Ages 5–8 get fewer stops. */
export function tourFor(role: string, tier?: StudentTier): TourStop[] | null {
  if (role === "PARENT") return PARENT_TOUR;
  if (role !== "STUDENT") return null;
  return STUDENT_TOUR.filter((s) => !s.tiers || s.tiers.includes(tier ?? "tier2"));
}

/** Show the tour? Never to staff, never during a live session; a replay (Help → Take the tour) ignores "seen". */
export function offerTour(o: { role: string; seen: boolean; live: boolean; replay: boolean }): boolean {
  if (o.role !== "PARENT" && o.role !== "STUDENT") return false;
  if (o.live) return false;
  return o.replay || !o.seen;
}

/** CSS selectors to try in order; the first visible match wins. */
export function targetSelectors(stop: TourStop): string[] {
  const at = stop.at;
  if (!at) return [];
  if ("page" in at) return [`[data-tour="${stop.id}"]`];
  if ("menu" in at) return ['nav[aria-label="Main"]'];
  return [`nav[aria-label="Main"] a[href="${at.nav}"]`, `a[href="${at.nav}"]`];
}

/** The seen flag lives in User.accessibilitySettings (a per-user preferences field), so no migration is needed. */
export const tourSeen = (settings: unknown): boolean =>
  !!settings && typeof settings === "object" && !Array.isArray(settings) && "tourSeenAt" in settings;

export const withTourSeen = (settings: unknown, at: Date): Record<string, unknown> => ({
  ...(settings && typeof settings === "object" && !Array.isArray(settings) ? (settings as Record<string, unknown>) : {}),
  tourSeenAt: at.toISOString(),
});

/** Shared device fallback: remembered per user in this browser too. */
export const tourSeenKey = (userId: string): string => `al-tour-seen:${userId}`;

/**
 * The stops to walk through, given what is on screen. A `page` stop whose element is missing (no child linked yet) is
 * skipped; a nav or menu stop that is folded away (phone) still shows, as a centred card. Never stuck on a missing target.
 */
export function placeStops(stops: TourStop[], state: (s: TourStop) => "shown" | "hidden" | "missing"): { stop: TourStop; anchored: boolean }[] {
  return stops.flatMap((stop) => {
    if (!stop.at) return [{ stop, anchored: false }];
    const st = state(stop);
    if (st === "missing" && "page" in stop.at) return [];
    return [{ stop, anchored: st === "shown" }];
  });
}

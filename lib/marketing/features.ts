// @featuretrace:marketing-site — The seven feature pages' content: one record each, rendered by the shared feature template.
// Layer: domain
// Data flow: FEATURES → app/features/[slug]/page.tsx → components/marketing/FeatureTemplate.tsx; app/features/page.tsx; app/page.tsx
// Related: components/marketing/FeatureTemplate.tsx, components/marketing/FeatureIndex.tsx, components/marketing/HomeContent.tsx
// Tests: tests/api/marketing-pages.test.ts
// Copy rule: describe only what the product does today (no customers, statistics, prices or integrations it lacks).

export type FeatureIcon = "building" | "shield" | "brain" | "book" | "video" | "award" | "receipt";

export interface FeaturePoint {
  title: string;
  body: string;
}

export interface Feature {
  slug: string;
  title: string;
  /** One line for cards and the related-features list. */
  summary: string;
  /** Paragraph under the h1. */
  intro: string;
  /** What the screenshot slot will show (also its caption). */
  screenshot: string;
  points: readonly [FeaturePoint, FeaturePoint, FeaturePoint];
  related: readonly [string, string, string];
  icon: FeatureIcon;
}

export const FEATURES: readonly Feature[] = [
  {
    slug: "live-sessions",
    title: "Live Sessions",
    summary: "Hybrid small groups: some students in the room, some online, each on their own lesson.",
    intro:
      "A session can be in person, online or hybrid. In a hybrid session the tutor teaches the students in the room and the students joining by video at the same time, and each student works on their own lesson at their own level.",
    screenshot: "Tutor live console: students grouped by in room and online, each with their lesson and need state",
    points: [
      {
        title: "In the room and online at once",
        body: "The live console groups students by where they are and shows each one's lesson, progress and whether they need help, in words as well as colour. Online students join by video (Teams, Zoom, Chime or another provider).",
      },
      {
        title: "Small groups by design",
        body: "Each centre sets its usual group size. Above 6 students the platform warns the person planning the session, because small-group tuition loses most of its benefit above 6–7 students.",
      },
      {
        title: "Attendance and catch-ups",
        body: "Attendance is recorded for each student. An absence creates a catch-up package for the missed work, due within 7 days, so nobody quietly falls behind.",
      },
    ],
    related: ["academic-intelligence", "gamification", "role-based-access"],
    icon: "video",
  },
  {
    slug: "academic-intelligence",
    title: "Academic Intelligence",
    summary: "Place each student by ability in each subject, not by age, and see who is falling behind.",
    intro:
      "Each student has an academic profile and a level in each subject. A student can read above their age and work below it in maths; their lessons follow their level, not their year group.",
    screenshot: "Student profile: reading and numeracy levels against expected level",
    points: [
      {
        title: "An academic profile per student",
        body: "Reading age, numeracy age, comprehension and writing are recorded from assessments and kept with the student's history.",
      },
      {
        title: "A level in each subject",
        body: "Assessments place the student in each subject. When they are ready, a promotion test moves them up; skipping a level is allowed when they pass.",
      },
      {
        title: "See who needs attention",
        body: "Supervisors see how far each class is ahead of or behind the expected level, and which students are most at risk.",
      },
    ],
    related: ["course-management", "live-sessions", "gamification"],
    icon: "brain",
  },
  {
    slug: "course-management",
    title: "Course Management",
    summary: "Courses, modules and lessons, with exercises that are marked automatically.",
    intro:
      "Tutors build courses from modules and lessons, keep them as drafts until they are ready, then publish or archive them. Lessons hold documents, videos, embedded material and exercises.",
    screenshot: "Lesson builder: a lesson's content and linked exercises",
    points: [
      {
        title: "Course, module, lesson",
        body: "Order modules and lessons the way you teach them. Courses move from Draft to Published to Archived, and progress is tracked per lesson.",
      },
      {
        title: "Exercises that mark themselves",
        body: "Exercises belong to a level lesson or a course lesson. Answers are marked on the server, and the answer key is never sent to the student's browser.",
      },
      {
        title: "A shared content library",
        body: "Tutors find and reuse exercises and resources from the centre's content library instead of rebuilding them for every course.",
      },
    ],
    related: ["academic-intelligence", "live-sessions", "gamification"],
    icon: "book",
  },
  {
    slug: "gamification",
    title: "Gamification",
    summary: "Rewards for mastery, not for clicking: points, badges and stars from tutors.",
    intro:
      "Students earn points when they master a lesson or reach a goal, never for doing more questions. Rewards are private to the student and their family; there are no public rankings.",
    screenshot: "Student awards: subject levels, mastery points, badges and stars from tutors",
    points: [
      {
        title: "Points for mastery",
        body: "50 points for a lesson mastered, 150 for a goal reached and 200 for a promotion test passed. Speed and volume earn nothing extra.",
      },
      {
        title: "Badges and stars from tutors",
        body: "Badges mark milestones. Tutors give stars with a specific reason, so students know exactly what they did well. A weekly group goal lets a class work towards one shared number, with nobody ranked.",
      },
      {
        title: "The centre stays in control",
        body: "Each centre can switch rewards off. Prizes are chosen by the student and handed over at the front desk, and each redemption is tracked.",
      },
    ],
    related: ["academic-intelligence", "live-sessions", "course-management"],
    icon: "award",
  },
  {
    slug: "financial-tracking",
    title: "Financial Tracking",
    summary: "Invoices, payments and refunds, with refunds approved before they are paid.",
    intro:
      "Finance staff issue invoices, record payments and see what is outstanding for their centre. Refunds go through an approval step, and every change is recorded in the audit log.",
    screenshot: "Fees: invoices by status with outstanding totals",
    points: [
      {
        title: "Invoices and payments",
        body: "Create invoices, record full or part payments and filter by status to see what is unpaid. The centre overview shows outstanding invoices and payments this month.",
      },
      {
        title: "Refunds need approval",
        body: "A refund is requested, then approved or rejected in the governance approvals queue before it counts. Supervisors without finance rights never see money figures.",
      },
      {
        title: "Families see their own bills",
        body: "Parents see their family's invoices and payment history, and nothing about anyone else's.",
      },
    ],
    related: ["role-based-access", "multi-centre", "live-sessions"],
    icon: "receipt",
  },
  {
    slug: "multi-centre",
    title: "Multi-Centre Support",
    summary: "Run several centres on one platform, with each centre's data kept apart.",
    intro:
      "Every student, session, invoice and record belongs to a centre. Staff see only their own centre; a super admin works across all of them.",
    screenshot: "Centre settings: group size, lesson length and rewards",
    points: [
      {
        title: "Each centre's data kept apart",
        body: "Every query is scoped to the signed-in person's centre, and the centre always comes from their session, never from what a browser sends.",
      },
      {
        title: "Each centre on its own clock",
        body: "Each centre has its own timezone, so today's sessions, schedules and reports follow local time.",
      },
      {
        title: "Your curriculum or ours",
        body: "A centre can write its own level lessons and promotion tests. They replace the platform versions for that centre only.",
      },
    ],
    related: ["role-based-access", "financial-tracking", "academic-intelligence"],
    icon: "building",
  },
  {
    slug: "role-based-access",
    title: "Role-Based Access",
    summary: "Eight roles, each seeing only what their job needs, with changes recorded.",
    intro:
      "From super admin to student, each role has its own home page and permissions. Pages and API routes check the role and the centre before they read or change anything.",
    screenshot: "Audit log: who changed what, and when",
    points: [
      {
        title: "Eight roles",
        body: "Super admin, centre admin, supervisor, finance admin, tutor, assessor, parent and student. Each signs in to a home page built for their work.",
      },
      {
        title: "Checked on every request",
        body: "Permissions are checked on the server for every page and API call, so hiding a button is never the only protection.",
      },
      {
        title: "An audit log of changes",
        body: "Creates, updates, deletions and approvals are recorded with who made them, when, and what changed. Centre admins review them in the governance pages.",
      },
    ],
    related: ["multi-centre", "financial-tracking", "live-sessions"],
    icon: "shield",
  },
];

export const FEATURE_SLUGS: readonly string[] = FEATURES.map((f) => f.slug);

export function featureBySlug(slug: string): Feature | undefined {
  return FEATURES.find((f) => f.slug === slug);
}

/** The feature's related pages, in the order given, skipping any that don't exist or repeat. */
export function relatedFeatures(slug: string): Feature[] {
  const f = featureBySlug(slug);
  if (!f) return [];
  const seen = new Set<string>([slug]);
  const out: Feature[] = [];
  for (const r of f.related) {
    const rel = featureBySlug(r);
    if (rel && !seen.has(r)) {
      seen.add(r);
      out.push(rel);
    }
  }
  return out;
}

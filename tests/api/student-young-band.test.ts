// @featuretrace:young-band — R2-9: the pages behind Home for ages 5–8 (help, plan, sessions, lesson, menu, awards).
// Layer: test
// Related: lib/help-requests.ts, lib/student-home.ts, lib/student-home-data.ts, components/shell/YoungRail.tsx,
//          app/dashboard/student/awards/page.tsx
import type { Mock } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HELP_ALREADY_OPEN, helpOpenText } from "@/lib/help-requests";
import { youngSteps } from "@/lib/student-home";
import { loadOpenHelp, type StudentHomeView } from "@/lib/student-home-data";
import { studentTier } from "@/lib/student-band";
import { showsNavItem } from "@/components/shell/AccountMenu";
import { youngTiles } from "@/components/shell/YoungRail";
import { POST } from "@/app/api/academic/help-requests/route";
import StudentHelpClient from "@/app/dashboard/student/help/StudentHelpClient";
import YoungHome from "@/components/student-home/YoungHome";
import SessionsView, { type UpcomingRow } from "@/components/student-pages/SessionsView";
import StudentWorkspace from "@/components/tutoring/StudentWorkspace";
import { LessonDetailClient } from "@/app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient";
import AwardsRedemptionPage from "@/app/dashboard/student/awards/page";
import { gamificationFor } from "@/lib/gamification-settings";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/dashboard/student", redirect: vi.fn(), notFound: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));
vi.mock("@/lib/tutoring/work-record", () => ({ recordWork: vi.fn() }));
vi.mock("@/lib/gamification-settings", () => ({ gamificationFor: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    helpRequest: { findFirst: vi.fn(), create: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn() },
  },
}));

const m = <T,>(fn: T) => fn as unknown as Mock;
const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

describe("item 1: a second tap on I need help", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m(auth).mockResolvedValue({ user: { id: "s1", name: "Mia", role: "STUDENT", centerId: "c1" } });
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue({
      studentId: "s1", centreId: "c1", endedAt: null, session: { id: "sess1", title: "Maths", status: "LIVE", tutorId: "t1" }, planItems: [],
    });
  });

  it("the refusal carries a code the page maps by band", async () => {
    m(prisma.helpRequest.findFirst).mockResolvedValue({ id: "h1" });
    const res = await POST(new NextRequest("http://localhost/api/v1/help-requests", { method: "POST", body: JSON.stringify({ sessionEnrollmentId: "e1" }) }));
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe(HELP_ALREADY_OPEN);
    expect(helpOpenText("tier1")).toBe("Your tutor knows. They are coming.");
    expect(helpOpenText("tier2")).not.toMatch(/already have an active/);
  });

  it("positive: with a request open, the button is disabled and says so (ages 5–8)", () => {
    const html = renderToStaticMarkup(
      h(StudentHelpClient, { tier: "tier1", helpRequests: [], helpOpen: true, liveEnrollment: { id: "e1", sessionTitle: "Maths", workingOn: null, exerciseId: null } }),
    );
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""[^>]*>/);
    expect(text(html)).toContain("Your tutor knows. They are coming.");
    expect(text(html)).not.toContain("I need help");
  });

  it("cleared: with nothing open the button asks again", () => {
    const html = renderToStaticMarkup(
      h(StudentHelpClient, { tier: "tier1", helpRequests: [], helpOpen: false, liveEnrollment: { id: "e1", sessionTitle: "Maths", workingOn: null, exerciseId: null } }),
    );
    expect(text(html)).toContain("I need help");
    expect(html).not.toMatch(/type="submit"[^>]*disabled=""/);
  });
});

describe("item 2: Help is coming on Home", () => {
  const view = (over: Partial<StudentHomeView> = {}): StudentHomeView => ({
    tier: "tier1", firstName: "Mia", fullName: "Mia Tran", centreName: null, todayLabel: "Wednesday", rewards: false, today: null,
    homework: [], dueThisWeek: { count: 0, soonest: null }, levels: [], levelChart: null, tutorNote: null, weeklyRun: null, groupGoal: null,
    stars: 0, nextSession: null, upcomingAssessment: null, goals: [], openHelp: null, ...over,
  });

  it("positive: an open help request shows the card, linked to the request", () => {
    const html = renderToStaticMarkup(h(YoungHome, { view: view({ openHelp: { id: "h1" } }) }));
    expect(text(html)).toContain("Help is coming");
    expect(text(html)).toContain("Your tutor knows. They are coming.");
    expect(html).toContain('href="/dashboard/student/help/h1"');
  });

  it("no card when none is open", () => {
    expect(text(renderToStaticMarkup(h(YoungHome, { view: view() })))).not.toContain("Help is coming");
  });

  it("only open statuses count, so a resolved request clears the card", async () => {
    m(prisma.helpRequest.findFirst).mockResolvedValue(null);
    expect(await loadOpenHelp("s1", "c1")).toBeNull();
    const where = m(prisma.helpRequest.findFirst).mock.calls[0][0].where;
    expect(where).toMatchObject({ studentId: "s1", centreId: "c1", status: { in: ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] } });
    m(prisma.helpRequest.findFirst).mockResolvedValue({ id: "h2" });
    expect(await loadOpenHelp("s1", "c1")).toEqual({ id: "h2" });
  });
});

describe("item 3: a tutor-led step has no Start button", () => {
  const steps = [
    { id: "1", title: "Sounds", kind: "COMPUTER" as const, minutes: 10, state: "done" as const },
    { id: "2", title: "Read with me", kind: "TUTOR_LED" as const, minutes: 10, state: "now" as const },
    { id: "3", title: "Draw", kind: "WRITTEN" as const, minutes: 10, state: "todo" as const },
  ];

  it("the current tutor-led step looks like 'With your tutor', not 'Now'", () => {
    expect(youngSteps(steps).map((s) => s.look)).toEqual(["done", "tutor", "paper"]);
  });

  it("Home shows the label and no Start link", () => {
    const html = renderToStaticMarkup(
      h(YoungHome, {
        view: {
          tier: "tier1", firstName: "Mia", fullName: "Mia", centreName: null, todayLabel: "", rewards: false, homework: [], dueThisWeek: { count: 0, soonest: null },
          levels: [], levelChart: null, tutorNote: null, weeklyRun: null, groupGoal: null, stars: 0, nextSession: null, upcomingAssessment: null, goals: [], openHelp: null,
          today: { sessionId: "s1", title: "Reading", tutorName: "Ms Priya", timeText: "4:00 pm", placeText: "Room 5", status: "LIVE", steps, doneCount: 1, continueHref: "/dashboard/student/session/s1", continueTitle: "Read with me" },
        },
      }),
    );
    expect(text(html)).toContain("With your tutor");
    expect(html).not.toContain('href="/dashboard/student/session/s1"');
    expect(text(html)).not.toMatch(/\bStart\b/);
  });
});

describe("item 4: session list, session page and lesson page in the band's words", () => {
  const row: UpcomingRow = {
    id: "s1", title: "Reading", subtitle: "Sounds", tutorName: "Ms Priya", timeText: "4:00 pm", minutes: 45,
    place: "room", location: "Room 5", live: false, join: null, joinOpensText: null,
  };

  it("the session list hides minutes for ages 5–8 and keeps them for older students", () => {
    const young = text(renderToStaticMarkup(h(SessionsView, { audience: "young", upcoming: [{ key: "k", label: "Today", items: [row] }], past: [] })));
    expect(young).not.toContain("45 min");
    expect(young).toContain("Reading");
    const older = text(renderToStaticMarkup(h(SessionsView, { audience: "student", upcoming: [{ key: "k", label: "Today", items: [row] }], past: [] })));
    expect(older).toContain("45 min");
  });

  it("the session page drops 'about N minutes' for ages 5–8", () => {
    const ws = {
      enrollmentId: "e1",
      session: { id: "s1", title: "Reading", status: "LIVE" as const, startTime: "2026-12-09T05:00:00Z", timeZone: "Australia/Sydney", sessionMode: "PHYSICAL" as const, meetingLink: null, videoRoomUrl: null, tutorName: "Ms Priya" },
      lessonTitle: null,
      items: [{ id: "i1", order: 1, kind: "WRITTEN" as const, title: "Draw a cat", startMinute: 0, plannedMinutes: 45, status: "TODO" as const, exerciseId: null, exerciseTitle: null }],
      currentItemId: "i1", openHelpRequest: null, endedAt: null, absence: null,
    };
    const young = text(renderToStaticMarkup(h(StudentWorkspace, { ws, young: true })));
    expect(young).not.toMatch(/about 45 minutes|45 min/);
    expect(text(renderToStaticMarkup(h(StudentWorkspace, { ws })))).toContain("about 45 minutes");
  });

  it("the lesson page: 'English · lesson 6', no difficulty, no time, no curriculum code", () => {
    const props = {
      placementId: "p1",
      placement: { id: "p1", subject: "ENGLISH", lessonsCompleted: 2, lessonsRequired: 10, readyForPromotion: false, currentAge: { displayLabel: "6.1", australianYear: "Year 1" } },
      lesson: {
        id: "l6", lessonNumber: 6, title: "Rhyming words", description: "Lesson 6 of the english curriculum for Year 1.", learningObjectives: [{ objective: "Hear a rhyme" }],
        difficultyScore: 80, estimatedMinutes: 45, curriculumCode: "AC9E1LY01", strandArea: "Literacy", subject: "ENGLISH",
      },
      completion: null, prevLesson: null, nextLesson: null, totalLessons: 10, timeZone: "Australia/Sydney",
    };
    const young = text(renderToStaticMarkup(h(LessonDetailClient, { ...props, young: true })));
    expect(young).toContain("English · lesson 6");
    for (const adult of ["Difficulty", "Challenging", "About 45", "AC9E1LY01", "of the english curriculum", "LESSON 6 OF 10"]) expect(young).not.toContain(adult);
    const older = text(renderToStaticMarkup(h(LessonDetailClient, props)));
    expect(older).toContain("Difficulty");
    expect(older).toContain("LESSON 6 OF 10");
  });
});

describe("item 6: Courses in the menu", () => {
  it("negative: hidden for a 5–8 student with no course", () => {
    expect(showsNavItem({ courses: false }, "/courses")).toBe(false);
    expect(youngTiles({ courses: false }).map((t) => t.href)).not.toContain("/courses");
  });

  it("edge: a 5–8 student enrolled in a course still sees Courses", () => {
    expect(youngTiles({ courses: true }).map((t) => t.href)).toContain("/courses");
  });

  it("older students (no fact set) keep it", () => {
    expect(showsNavItem({}, "/courses")).toBe(true);
  });

  it("edge: the band comes from the date of birth at each render, so it changes on the 9th birthday", () => {
    const dob = new Date("2017-12-10T00:00:00Z");
    expect(studentTier(dob, new Date("2026-12-09T12:00:00Z"), "Australia/Sydney")).toBe("tier1");
    expect(studentTier(dob, new Date("2026-12-10T00:00:00Z"), "Australia/Sydney")).toBe("tier2");
  });
});

describe("item 7: the prize shop is off", () => {
  it("negative: the awards URL explains instead of a 404", async () => {
    m(auth).mockResolvedValue({ user: { id: "s1", role: "STUDENT", centerId: "c1" } });
    m(gamificationFor).mockResolvedValue({ enabled: true, prizeShop: false });
    const html = renderToStaticMarkup(await AwardsRedemptionPage());
    expect(text(html)).toContain("Your centre doesn't have a prize shop");
    expect(html).toContain('href="/dashboard/student"');
    expect(html).not.toContain('href="/dashboard/student/awards"');
  });
});

describe("ages 5–8 on a phone and a tablet (review 3, mobile M-3, M-10)", () => {
  const user = { name: "Mia Chen", email: "m@x", role: "STUDENT" as const, courses: true };
  it("negative: below 768 px no rail tile has a fixed 64 px width, so five tiles, the avatar and Help fit 390 px", async () => {
    const { default: YoungRail } = await import("@/components/shell/YoungRail");
    const html = renderToStaticMarkup(h(YoungRail, { user }));
    const nav = html.match(/<nav aria-label="Main"[^>]*>.*<\/nav>/s)?.[0] ?? "";
    const tiles = [...nav.matchAll(/<a [^>]*class="([^"]*)"/g)].map((m) => m[1]);
    expect(tiles).toHaveLength(5);
    for (const cls of tiles) {
      expect(cls.split(" ")).not.toContain("w-16");
      expect(cls.split(" ")).toContain("md:w-[84px]");
    }
    expect(nav).toMatch(/^<nav aria-label="Main" class="[^"]*min-w-0 flex-1/);
    const help = html.match(/<a [^>]*href="\/dashboard\/student\/help"[^>]*>/)?.[0] ?? "";
    expect(help).toMatch(/ h-14 /);
  });
  it("positive: the account menu opens upwards on the phone bar and to the right of the tablet rail", async () => {
    const { MENU_PLACE } = await import("@/components/shell/AccountMenu");
    expect(MENU_PLACE.rail).toMatch(/(^| )bottom-full( |$)/);
    expect(MENU_PLACE.rail).toMatch(/(^| )right-0( |$)/);
    expect(MENU_PLACE.rail).toMatch(/md:left-full/);
  });
});

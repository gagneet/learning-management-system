// @featuretrace:session-wrap-up — WF-3b: the register page in wrap-up mode (presence pre-fill, outcome per lesson, family note) and the body it sends.
// Layer: test
// Data flow: tests → AttendanceMarkingClient + WrapUpFields (renderToStaticMarkup), wrapUpBody (centre-scoped)
// Related: app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx
//          app/dashboard/tutor/attendance/[sessionId]/WrapUpFields.tsx
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AttendanceMarkingClient, type AttendanceSession } from "@/app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient";
import { initialDraft, wrapUpBody } from "@/app/dashboard/tutor/attendance/[sessionId]/WrapUpFields";
import type { WrapUpStudent } from "@/lib/tutoring/wrap-up-load";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

const ST = (over: Partial<WrapUpStudent> = {}): WrapUpStudent => ({
  enrollmentId: "e1", studentId: "s1", name: "Ava Brown", endedAt: null, joinedAt: new Date(), wrapUpAt: null, familyNote: null, attendance: null, rules: { passMark: 80, timeFactor: 1.5 },
  lessons: [{ ageLessonId: "L1", title: "Lesson 4: Fractions", done: 2, total: 2, score: 90, suggested: "ADVANCE", saved: null }],
  ...over,
});
const enrolment = (studentId: string, name: string, joinedAt: Date | null) =>
  ({ id: `e-${studentId}`, studentId, joinedAt, student: { id: studentId, name, email: null, avatar: null }, course: null }) as unknown as AttendanceSession["studentEnrollments"][number];
const SESSION = {
  id: "sess1", title: "Maths", tutor: { name: "T" }, attendanceRecords: [],
  studentEnrollments: [enrolment("s1", "Ava Brown", new Date()), enrolment("s2", "Ben Lee", null)],
} as unknown as AttendanceSession;

describe("register page in wrap-up mode", () => {
  it("pre-marks Present for a student who joined, shows the suggestion and the family note, and saves as a wrap-up", () => {
    const html = renderToStaticMarkup(createElement(AttendanceMarkingClient, { sessionData: SESSION, wrapUp: [ST(), ST({ enrollmentId: "e2", studentId: "s2", name: "Ben Lee", joinedAt: null })] }));
    expect(html).toContain("Save wrap-up");
    expect(html).toContain("suggested: Advance");
    expect(html).toContain("2 of 2 done · 90%");
    expect(html).toContain("Note for the family");
    // Ava joined → Present pressed; Ben didn't → nothing pressed.
    expect(html.match(/aria-pressed="true"/g)?.length).toBe(1);
    expect(html).toContain("1 of 2 marked");
  });

  it("without wrap-up rows it stays the plain register", () => {
    const html = renderToStaticMarkup(createElement(AttendanceMarkingClient, { sessionData: SESSION }));
    expect(html).toContain("Save attendance");
    expect(html).not.toContain("Note for the family");
    expect(html).toContain("0 of 2 marked");
  });
});

describe("wrapUpBody", () => {
  const present = () => false;
  it("sends the chosen outcomes and the note", () => {
    const d = initialDraft(ST());
    d.familyNote = "  Well done  ";
    expect(wrapUpBody([ST()], { s1: d }, present)).toEqual({
      students: [{ studentId: "s1", familyNote: "Well done", outcomes: [{ ageLessonId: "L1", outcome: "ADVANCE", reason: undefined }] }],
    });
  });

  it("asks for an outcome when nothing was suggested, and a reason for Repeat", () => {
    const waiting = ST({ lessons: [{ ...ST().lessons[0], suggested: null }] });
    expect(wrapUpBody([waiting], { s1: initialDraft(waiting) }, present)).toMatch(/Choose what happens next for Ava Brown/);
    const d = initialDraft(ST());
    d.lessons.L1 = { outcome: "REPEAT", reason: " " };
    expect(wrapUpBody([ST()], { s1: d }, present)).toMatch(/Say why Ava Brown repeats/);
  });

  it("an absent student is Not assessed without choosing", () => {
    const waiting = ST({ lessons: [{ ...ST().lessons[0], suggested: null }] });
    expect(wrapUpBody([waiting], { s1: initialDraft(waiting) }, () => true)).toEqual({
      students: [{ studentId: "s1", familyNote: null, outcomes: [{ ageLessonId: "L1", outcome: "NOT_ASSESSED" }] }],
    });
  });
});

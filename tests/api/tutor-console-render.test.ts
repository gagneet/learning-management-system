// @featuretrace:session-end — WF-3a: the whole TutorConsole rendered on the server: "End session for all", the Finished group,
// and "End session for [student]" / "Session ended for [student]" in the focus panel. (Clicks are E2E; this checks what is shown.)
// Layer: test
// Data flow: tests → components/tutoring/TutorConsole.tsx (renderToStaticMarkup) (centre-scoped)
// Related: components/tutoring/TutorConsole.tsx
//          lib/tutoring/session-end.ts
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TutorConsole, { type ConsoleSession, type ConsoleTile } from "@/components/tutoring/TutorConsole";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

const SESSION: ConsoleSession = {
  id: "sess1",
  title: "Tuesday Maths",
  status: "LIVE",
  mode: "HYBRID",
  timesLabel: "4:00 – 5:00 pm",
  timeZone: "Australia/Sydney",
  liveMinutes: 30,
  videoHref: null,
};
const tile = (over: Partial<ConsoleTile>): ConsoleTile => ({
  enrollmentId: "e1",
  studentId: "s1",
  studentName: "Ava Brown",
  lessonTitle: null,
  state: "on_track",
  reason: "Working",
  current: null,
  minutesOnItem: null,
  activeMinutes: 10,
  minutesSinceVisit: null,
  help: null,
  location: "room",
  waitMinutes: null,
  planDone: 0,
  planTotal: 2,
  ...over,
});
const FOCUS = { plan: { enrollmentId: "e1", studentName: "Ava Brown", level: null, items: [] }, workRecord: [], paper: [] };
const render = (tiles: ConsoleTile[], focusId: string | null = null, status: ConsoleSession["status"] = "LIVE"): string =>
  renderToStaticMarkup(createElement(TutorConsole, { session: { ...SESSION, status }, tiles, focusId, focus: focusId ? FOCUS : null }));

describe("TutorConsole (WF-3a)", () => {
  it("the header ends the session for all, and an ended student sits in a Finished group", () => {
    const html = render([tile({}), tile({ enrollmentId: "e2", studentId: "s2", studentName: "Ben Cole", state: "done", reason: "Ended for this student", endedAt: "2026-12-08T05:40:00.000Z" })]);
    expect(html).toContain("End session for all");
    expect(html).toContain('aria-label="Finished students"');
    expect(html).toContain("Still working");
    // Ben is listed under Finished, not with the students still working.
    expect(html.indexOf("Ben Cole")).toBeGreaterThan(html.indexOf('aria-label="Finished students"'));
  });

  it("no Finished group while nobody has ended", () => {
    const html = render([tile({})]);
    expect(html).not.toContain("Finished students");
    expect(html).toContain("All students");
  });

  it("the focus panel offers 'End session for Ava' while she works, and says when it ended once it has", () => {
    expect(render([tile({})], "e1")).toContain("End session for Ava");
    const ended = render([tile({ endedAt: "2026-12-08T05:40:00.000Z" })], "e1");
    expect(ended).not.toContain("End session for Ava");
    expect(ended).toContain("Session ended for Ava at 4:40 pm");
  });

  it("nothing to end outside a live session", () => {
    const html = render([tile({})], "e1", "COMPLETED");
    expect(html).not.toContain("End session for Ava");
    expect(html).not.toContain("End session for all");
  });

  it("WF-3c: Reopen is offered only when the server allows it, with the tutor's deadline in centre time", () => {
    const ended = { endedAt: "2026-12-08T05:40:00.000Z" };
    expect(render([tile(ended)], "e1")).not.toContain("Reopen for Ava");
    expect(render([tile({ ...ended, reopen: { until: "2026-12-08T05:45:00.000Z" } })], "e1")).toContain("Reopen for Ava (until 4:45 pm)");
    expect(render([tile({ ...ended, reopen: { until: null } })], "e1")).toMatch(/Reopen for Ava<\/button>/);
    const done = (reopen: ConsoleSession["reopen"]): string =>
      renderToStaticMarkup(createElement(TutorConsole, { session: { ...SESSION, status: "COMPLETED", reopen }, tiles: [tile(ended)], focusId: null, focus: null }));
    expect(done(null)).not.toContain("Reopen session");
    expect(done({ until: "2026-12-08T05:45:00.000Z" })).toContain("Reopen session (until 4:45 pm)");
  });
});

describe("TutorConsole (WF-6 presence, WF-8 header)", () => {
  it("the focus panel has one-tap presence for a hybrid session: In room, Online, Not here, the current one pressed", () => {
    const html = render([tile({ presence: "online" })], "e1");
    expect(html).toContain('aria-label="Register for Ava Brown"');
    expect(html).toMatch(/aria-pressed="false"[^>]*>In room</);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Online</);
    expect(html).toMatch(/aria-pressed="false"[^>]*>Not here</);
  });

  it("an in-room session offers In room and Not here only", () => {
    const html = renderToStaticMarkup(createElement(TutorConsole, { session: { ...SESSION, mode: "PHYSICAL" }, tiles: [tile({})], focusId: "e1", focus: FOCUS }));
    expect(html).toContain(">In room<");
    expect(html).not.toContain(">Online<");
    expect(html).toContain(">Not here<");
  });

  it("suggests Present for a student active with no register mark", () => {
    const html = render([tile({ suggestPresent: true, location: "online" })], "e1");
    expect(html).toContain("Active in the session but not on the register.");
  });

  it("no presence control outside a live session", () => {
    expect(render([tile({})], "e1", "SCHEDULED")).not.toContain("Register for Ava Brown");
  });

  it("the arrival warning offers Mark late for each student", () => {
    const html = render([tile({ register: "Absent", arrived: true, studentName: "Leo Okafor" })]);
    expect(html).toContain("Mark Leo late");
  });

  it("the header summary is shown only while the session is live", () => {
    expect(render([tile({})])).toContain("1 on track");
    expect(render([tile({})], null, "SCHEDULED")).not.toContain("1 on track");
    expect(render([tile({})], null, "COMPLETED")).not.toContain("1 on track");
  });
});

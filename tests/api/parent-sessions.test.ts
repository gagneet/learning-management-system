// @featuretrace:parent-sessions — Parent Sessions page: the child's upcoming sessions and the past four weeks, grouped by day in centre time.
// Layer: test
// Data flow: enrolment rows → sessionRows → groupByDay in centre time (centre-scoped)
// Related: lib/parent-sessions.ts
//          app/dashboard/parent/sessions/ParentSessionsView.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { attendanceWord, placeLabel, sessionRows, groupByDay, type SessionInput, recentAttendance } from "@/lib/parent-sessions";
import { relativeDay } from "@/lib/parent-overview";
import { ParentSessionsView } from "@/app/dashboard/parent/sessions/ParentSessionsView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const TZ = "Australia/Sydney";
const NOW = new Date("2026-12-01T23:00:00Z"); // Wed 2 Dec 2026, 10:00 AEDT
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

const row = (over: Partial<SessionInput> = {}): SessionInput => ({
  id: "se1",
  title: "Maths & Reading",
  startTime: new Date("2026-12-07T05:00:00Z"), // Mon 7 Dec 4:00 pm
  status: "SCHEDULED",
  sessionMode: "PHYSICAL",
  tutorName: "Priya Sharma",
  attendance: null,
  ...over,
});

describe("relativeDay", () => {
  it("today, yesterday, the weekday within a week, else the date (centre time)", () => {
    expect(relativeDay(new Date("2026-12-01T21:00:00Z"), NOW, TZ)).toBe("today");
    expect(relativeDay(new Date("2026-11-30T21:00:00Z"), NOW, TZ)).toBe("yesterday");
    expect(relativeDay(new Date("2026-11-29T01:00:00Z"), NOW, TZ)).toBe("Sunday");
    expect(relativeDay(new Date("2026-11-18T01:00:00Z"), NOW, TZ)).toBe("Wed 18 Nov");
  });
});

describe("parent sessions shaping", () => {
  it("place in words: In room, Online, In room or online", () => {
    expect(placeLabel("PHYSICAL")).toBe("In room");
    expect(placeLabel("ONLINE")).toBe("Online");
    expect(placeLabel("HYBRID")).toBe("In room or online");
  });

  it("attendance in words (never colour alone)", () => {
    expect(attendanceWord("COMPLETED", "PRESENT").label).toBe("Attended");
    expect(attendanceWord("COMPLETED", "LATE").label).toBe("Late");
    expect(attendanceWord("COMPLETED", "ABSENT").label).toBe("Absent");
    expect(attendanceWord("COMPLETED", "EXCUSED").label).toBe("Excused");
    expect(attendanceWord("COMPLETED", null).label).toBe("Not marked");
    expect(attendanceWord("CANCELLED", null).label).toBe("Session cancelled");
  });

  it("WF-5: a past session nobody started reads as waiting for the centre, not \"Not marked\"", () => {
    expect(attendanceWord("SCHEDULED", null).label).toBe("Waiting for the centre to confirm");
    expect(attendanceWord("SCHEDULED", "PENDING").label).toBe("Waiting for the centre to confirm");
    // a reported absence still says so
    expect(attendanceWord("SCHEDULED", "ABSENT").label).toBe("Absent");
    // negative: a session that ran and has no register is still "Not marked"
    expect(attendanceWord("COMPLETED", "PENDING").label).toBe("Not marked");
  });

  it("upcoming rows can be reported until reported; past rows carry attendance; times in centre time", () => {
    const [up, reported, past, cancelled] = sessionRows(
      [
        row(),
        row({ id: "se2", attendance: "ABSENT" }),
        row({ id: "se3", startTime: new Date("2026-11-30T05:00:00Z"), status: "COMPLETED", attendance: "PRESENT", sessionMode: "ONLINE" }),
        row({ id: "se4", startTime: new Date("2026-12-09T05:00:00Z"), status: "CANCELLED" }),
      ],
      NOW,
      TZ,
    );
    expect(up).toMatchObject({ time: "4:00 pm", place: "In room", upcoming: true, canReport: true, reported: false, status: null, label: "Mon 7 Dec · 4:00 pm · Maths & Reading" });
    expect(reported).toMatchObject({ canReport: true, reported: true });
    expect(past).toMatchObject({ upcoming: false, canReport: false, place: "Online", status: { label: "Attended" } });
    expect(cancelled).toMatchObject({ upcoming: true, canReport: false, status: { label: "Session cancelled" } });
  });

  it("groups by centre day, keeping order", () => {
    const rows = sessionRows([row(), row({ id: "b", startTime: new Date("2026-12-07T07:00:00Z") }), row({ id: "c", startTime: new Date("2026-12-08T05:00:00Z") })], NOW, TZ);
    const groups = groupByDay(rows, NOW, TZ);
    expect(groups.map((g) => [g.day, g.rows.map((r) => r.id)])).toEqual([
      ["Mon 7 Dec", ["se1", "b"]],
      ["Tue 8 Dec", ["c"]],
    ]);
  });
});

describe("ParentSessionsView", () => {
  const rows = sessionRows(
    [
      row(),
      row({ id: "se3", startTime: new Date("2026-11-30T05:00:00Z"), status: "COMPLETED", attendance: "ABSENT" }),
    ],
    NOW,
    TZ,
  );
  const v = { child: { id: "s1", first: "Aarav" }, upcoming: groupByDay(rows.filter((r) => r.upcoming), NOW, TZ), past: groupByDay(rows.filter((r) => !r.upcoming), NOW, TZ) };

  it("one h1, upcoming and past sections, rows with time, title, place, tutor", () => {
    const html = renderToStaticMarkup(h(ParentSessionsView, { v }));
    expect(html.match(/<h1/g)).toHaveLength(1);
    const t = text(html);
    expect(t).toContain("Sessions");
    expect(t).toContain("Upcoming");
    expect(t).toContain("Past four weeks");
    expect(t).toContain("Mon 7 Dec");
    expect(t).toMatch(/4:00 pm Maths & Reading In room · Priya Sharma/);
    expect(t).toContain("Absent");
  });

  it("upcoming rows get Absent or late?; past rows don't", () => {
    const html = renderToStaticMarkup(h(ParentSessionsView, { v }));
    // One button (its accessible name also names the session, so count the visible text).
    expect(html.match(/>Absent or late\?</g)).toHaveLength(1);
    expect(html).toMatch(/aria-label="Absent or late: [^"]+"/);
  });

  it("WF-14: every row opens its session page; a reported absence can be taken back before the start", () => {
    const html = renderToStaticMarkup(h(ParentSessionsView, { v }));
    expect(html).toContain('href="/dashboard/parent/sessions/se1"');
    expect(html).toContain('href="/dashboard/parent/sessions/se3"');
    const reported = sessionRows([row({ attendance: "ABSENT" })], NOW, TZ);
    const t = text(renderToStaticMarkup(h(ParentSessionsView, { v: { ...v, upcoming: groupByDay(reported, NOW, TZ) } })));
    expect(t).toContain("Absence reported");
    expect(t).toContain("Aarav can come after all");
  });

  it("empty states in words", () => {
    const t = text(renderToStaticMarkup(h(ParentSessionsView, { v: { ...v, upcoming: [], past: [] } })));
    expect(t).toContain("No upcoming sessions for Aarav.");
    expect(t).toContain("No sessions in the past four weeks.");
  });
});

describe("WF-12: recent sessions on the overview say whether the child was there", () => {
  it("Attended / Absent once marked, Did not run when cancelled, nothing before the register", () => {
    expect(recentAttendance("COMPLETED", "PRESENT")).toBe("Attended");
    expect(recentAttendance("COMPLETED", "ABSENT")).toBe("Absent");
    expect(recentAttendance("CANCELLED", null)).toBe("Did not run");
    expect(recentAttendance("CANCELLED", "PRESENT")).toBe("Did not run");
    expect(recentAttendance("COMPLETED", "PENDING")).toBeNull();
    expect(recentAttendance("LIVE", null)).toBeNull();
  });
});

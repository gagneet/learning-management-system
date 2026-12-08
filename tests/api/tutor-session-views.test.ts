// @featuretrace:tutor-session-views — Planner preview lanes, the sessions month grid, roster split and seat wording.
// Layer: test
// Data flow: tests → lib/tutoring/session-views.ts (global)
// Related: lib/tutoring/session-views.ts
//          lib/tutoring/plan.ts
//          lib/tutoring/console.ts
import { monthGrid, monthParam, planLanes, previewPlans, rosterGroups, seatsLabel, shiftMonth } from "@/lib/tutoring/session-views";

const TZ = "Australia/Sydney";

describe("previewPlans", () => {
  it("builds each picked student's plan with staggered tutor time, as the server will", () => {
    const plans = previewPlans(
      [
        { id: "a", name: "Ava", lesson: { id: "L1", title: "Fractions" } },
        { id: "b", name: "Ben", lesson: null },
      ],
      60,
    );
    expect(plans).toHaveLength(2);
    expect(plans[0].items.map((i) => i.kind)).toEqual(["TUTOR_LED", "COMPUTER", "WRITTEN"]);
    expect(plans[0].items[0].title).toBe("Fractions: with the tutor");
    expect(plans[1].items.find((i) => i.kind === "TUTOR_LED")?.startMinute).toBe(20);
    expect(plans[1].items[0].title).toBe("Computer practice");
  });
  it("is empty when nobody is picked", () => {
    expect(previewPlans([], 60)).toEqual([]);
  });
});

describe("planLanes", () => {
  it("groups the preview into computer, with tutor and written lanes, ordered by start", () => {
    const lanes = planLanes(previewPlans([{ id: "a", name: "Ava", lesson: null }, { id: "b", name: "Ben", lesson: null }], 60));
    expect(lanes.map((l) => l.label)).toEqual(["Computer", "With tutor", "Written"]);
    const tutor = lanes[1];
    expect(tutor.items.map((i) => i.studentName)).toEqual(["Ava", "Ben"]);
    expect(tutor.items.map((i) => i.startMinute)).toEqual([0, 20]);
    expect(lanes[0].totalMinutes).toBeGreaterThan(0);
  });
});

describe("month grid", () => {
  it("lays a month out in Monday-first weeks with the sessions on their centre-local day", () => {
    // 2027-02-02 16:00 Sydney = 05:00 UTC
    const grid = monthGrid(2027, 1, [{ id: "s1", startTime: new Date("2027-02-02T05:00:00Z") }], TZ, new Date("2027-02-10T00:00:00Z"));
    expect(grid.label).toBe("February 2027");
    expect(grid.weeks[0]).toHaveLength(7);
    // 1 Feb 2027 is a Monday
    expect(grid.weeks[0][0]).toMatchObject({ day: 1, inMonth: true });
    const feb2 = grid.weeks[0][1];
    expect(feb2.sessions.map((s) => s.id)).toEqual(["s1"]);
    expect(grid.weeks.flat().filter((d) => d.isToday)).toHaveLength(1);
    expect(grid.weeks.flat().filter((d) => d.inMonth)).toHaveLength(28);
  });
  it("pads the first week with the previous month's days", () => {
    const grid = monthGrid(2026, 11, [], TZ, new Date("2026-12-02T00:00:00Z")); // 1 Dec 2026 is a Tuesday
    expect(grid.weeks[0][0]).toMatchObject({ day: 30, inMonth: false });
    expect(grid.weeks[0][1]).toMatchObject({ day: 1, inMonth: true });
  });
  it("month params round-trip and shift across years", () => {
    expect(monthParam(2026, 11)).toBe("2026-12");
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth(2027, 0, -1)).toEqual({ year: 2026, month: 11 });
  });
});

describe("rosterGroups", () => {
  const roster = [{ id: "1", name: "Ava" }, { id: "2", name: "Ben" }];
  it("an in-centre session puts everyone in the room", () => {
    expect(rosterGroups("PHYSICAL", roster, new Set()).map((g) => [g.title, g.tiles.length])).toEqual([["In the room", 2]]);
  });
  it("a hybrid session counts an open video join as online and never guesses the room", () => {
    const groups = rosterGroups("HYBRID", roster, new Set(["2"]));
    expect(groups.map((g) => g.title)).toEqual(["Online", "Location unknown"]);
    expect(groups[0].tiles[0].name).toBe("Ben");
  });
  it("WF-14c: a place on the register (a parent's \"joining online\", or the tutor's mark) wins, as on the console; extra fields pass through", () => {
    const marked = [{ id: "1", name: "Ava", marked: "ONLINE" as const, notice: "Joining online" }, { id: "2", name: "Ben", marked: "IN_ROOM" as const, notice: null }];
    const groups = rosterGroups("HYBRID", marked, new Set());
    expect(groups.map((g) => [g.title, g.tiles.map((t) => t.name)])).toEqual([["In the room", ["Ben"]], ["Online", ["Ava"]]]);
    expect(groups[1].tiles[0].notice).toBe("Joining online");
    // An in-centre session stays in the room whatever the register says.
    expect(rosterGroups("PHYSICAL", marked, new Set()).map((g) => g.title)).toEqual(["In the room"]);
  });
});

describe("seatsLabel", () => {
  it("says how many of the seats are taken", () => {
    expect(seatsLabel(4, 6)).toBe("4 of 6 seats");
    expect(seatsLabel(1, null)).toBe("1 student");
    expect(seatsLabel(0, null)).toBe("No students yet");
  });
});

describe("session list parts", () => {
  // Rendered without hooks, so renderToStaticMarkup works for these server parts.
  const row = {
    id: "s1", title: "Tue Maths", status: "SCHEDULED" as const, sessionMode: "PHYSICAL" as const, physicalLocation: "Room 2",
    meetingLink: null, startTime: new Date("2027-02-02T05:00:00Z"), endTime: null, duration: 60, maxStudents: 6, studentCount: 7,
  };
  it("a session card: the title is the one stretched link, with a seat bar and its actions outside the link", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement: h } = await import("react");
    const { SessionCard } = await import("@/components/tutoring/SessionListParts");
    const html = renderToStaticMarkup(h(SessionCard, { s: row, timeZone: TZ }));
    expect(html.match(/class="card-link/g)).toHaveLength(1);
    expect(html).toContain('href="/dashboard/tutor/sessions/s1/live"');
    expect(html).toContain(">Start session<");
    expect(html).toContain("7 of 6 seats");
    expect(html).toContain("1 above the recommended 6");
    expect(html).toContain("In room · Room 2");
  });
  it("online sessions lead to the video room; a live one says so", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement: h } = await import("react");
    const { SessionActions } = await import("@/components/tutoring/SessionListParts");
    const html = renderToStaticMarkup(h(SessionActions, { s: { ...row, sessionMode: "ONLINE", status: "LIVE", meetingLink: "https://example.com/m" } }));
    expect(html).toContain('href="/dashboard/tutor/sessions/s1/video"');
    expect(html).toContain(">Live video<");
    expect(html).toContain("Meeting link");
  });
});

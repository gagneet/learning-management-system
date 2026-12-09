// @featuretrace:tutoring-console — Live console redesign: where each student is, who needs you now, the room at a glance, tiles.
// Layer: test
// Related: lib/tutoring/console.ts
//          components/tutoring/ConsoleParts.tsx
//          app/dashboard/tutor/sessions/[id]/live/page.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  groupByLocation,
  needsYouNow,
  roomSummary,
  studentLocation,
  waitMinutes,
  type ConsoleLocation,
  type NeedState,
} from "@/lib/tutoring/console";
import { ConsoleTileButton, NeedsYouNow, RoomAtAGlance, sessionTimesLabel } from "@/components/tutoring/ConsoleParts";
import type { ConsoleTile } from "@/components/tutoring/TutorConsole";

const start = new Date("2026-12-02T05:00:00Z");
const at = (min: number): Date => new Date(start.getTime() + min * 60_000);

describe("studentLocation", () => {
  it("in-room and online sessions say where everyone is", () => {
    expect(studentLocation("PHYSICAL", false)).toBe("room");
    expect(studentLocation("PHYSICAL", true)).toBe("room");
    expect(studentLocation("ONLINE", false)).toBe("online");
  });
  it("in a hybrid session a student in the video call is online; otherwise we don't know (no seat check-in exists)", () => {
    expect(studentLocation("HYBRID", true)).toBe("online");
    expect(studentLocation("HYBRID", false)).toBe("unknown");
  });
  it("WF-6: in a hybrid session the register's place wins over the video join", () => {
    expect(studentLocation("HYBRID", false, "IN_ROOM")).toBe("room");
    expect(studentLocation("HYBRID", true, "IN_ROOM")).toBe("room");
    expect(studentLocation("HYBRID", false, "ONLINE")).toBe("online");
    expect(studentLocation("HYBRID", true, null)).toBe("online");
    // The session's own mode is never overridden.
    expect(studentLocation("PHYSICAL", false, "ONLINE")).toBe("room");
  });
});

describe("waitMinutes", () => {
  const base = { helpCreatedAt: null, lastActiveAt: null, startedAt: null };
  it("help: since the request; idle: since last activity or the item start; stuck: time on the item", () => {
    expect(waitMinutes({ ...base, state: "help", helpCreatedAt: at(6) }, at(10))).toBe(4);
    expect(waitMinutes({ ...base, state: "idle", lastActiveAt: at(2), startedAt: at(1) }, at(10))).toBe(8);
    expect(waitMinutes({ ...base, state: "idle" }, at(10))).toBeNull();
    expect(waitMinutes({ ...base, state: "stuck", startedAt: at(0) }, at(16))).toBe(16);
    expect(waitMinutes({ ...base, state: "stuck", helpCreatedAt: at(8), startedAt: at(0) }, at(10))).toBe(2);
    expect(waitMinutes({ ...base, state: "on_track", startedAt: at(0) }, at(10))).toBeNull();
  });
  it("WF-8: waiting for the tutor counts from the item's planned start", () => {
    expect(waitMinutes({ ...base, state: "waiting", dueAt: at(5) }, at(17))).toBe(12);
    expect(waitMinutes({ ...base, state: "waiting" }, at(17))).toBeNull();
    expect(waitMinutes({ ...base, state: "away", dueAt: at(5) }, at(17))).toBeNull();
  });
});

const t = (id: string, state: NeedState, wait: number | null, location: ConsoleLocation = "room") => ({ id, state, waitMinutes: wait, location });

describe("needsYouNow", () => {
  it("help, idle and stuck only; most in need first, then longest wait (unknown waits last)", () => {
    const q = needsYouNow([t("o", "on_track", 3), t("s1", "stuck", 16), t("h1", "help", 2), t("i", "idle", 6), t("h2", "help", 4), t("s2", "stuck", null), t("d", "done", 0), t("s3", "stuck", 20)]);
    expect(q.map((x) => x.id)).toEqual(["h2", "h1", "i", "s3", "s1", "s2"]);
  });
  it("WF-8: students waiting for the tutor are listed too, after help, idle and stuck, longest first; not-here-yet is not", () => {
    const q = needsYouNow([t("w1", "waiting", 3), t("a", "away", null), t("s", "stuck", 4), t("w2", "waiting", 12), t("o", "on_track", null)]);
    expect(q.map((x) => x.id)).toEqual(["s", "w2", "w1"]);
  });
});

describe("roomSummary", () => {
  it("counts each state and each location; average wait is over open help requests", () => {
    const s = roomSummary([t("a", "help", 4), t("b", "help", 2, "online"), t("c", "on_track", null, "online"), t("d", "done", null, "unknown")]);
    expect(s.counts).toEqual({ help: 2, idle: 0, stuck: 0, waiting: 0, on_track: 1, away: 0, done: 1 });
    expect([s.room, s.online, s.unknown]).toEqual([1, 2, 1]);
    expect(s.avgWaitMinutes).toBe(3);
    expect(roomSummary([t("c", "on_track", null)]).avgWaitMinutes).toBeNull();
  });
  it("a medium-priority request (shown as Stuck) is still someone waiting; a stuck student who never asked is not", () => {
    expect(roomSummary([{ ...t("m", "stuck", 6), help: { id: "h" } }]).avgWaitMinutes).toBe(6);
    expect(roomSummary([{ ...t("s", "stuck", 30), help: null }]).avgWaitMinutes).toBeNull();
  });
});

describe("groupByLocation", () => {
  it("In the room, Online, then Location unknown; empty groups left out; order inside a group kept", () => {
    const g = groupByLocation([t("a", "help", 1, "online"), t("b", "idle", 1, "room"), t("c", "done", 1, "online")]);
    expect(g.map((x) => [x.location, x.title, x.tiles.map((y) => y.id)])).toEqual([
      ["room", "In the room", ["b"]],
      ["online", "Online", ["a", "c"]],
    ]);
    expect(groupByLocation([t("a", "help", 1, "unknown")])[0].title).toBe("Location unknown");
  });
});

const tile = (over: Partial<ConsoleTile> = {}): ConsoleTile => ({
  enrollmentId: "e1",
  studentId: "s1",
  studentName: "Aarav Patel",
  lessonTitle: null,
  state: "help",
  reason: "Asked for help",
  current: { kind: "COMPUTER", title: "Two-digit addition" },
  minutesOnItem: 6,
  activeMinutes: 20,
  minutesSinceVisit: 12,
  help: { id: "h1", status: "PENDING", priority: "HIGH", message: "I don't get carrying the 1" },
  location: "room",
  waitMinutes: 4,
  planDone: 2,
  planTotal: 5,
  ...over,
});

describe("ConsoleTileButton", () => {
  const html = renderToStaticMarkup(h(ConsoleTileButton, { tile: tile(), selected: true, onOpen: () => undefined }));
  it("keeps the console-tile test id and puts the name in the first semibold span", () => {
    expect(html).toContain('data-testid="console-tile"');
    expect(html).toContain('aria-pressed="true"');
    expect(/<span class="[^"]*\bfont-semibold\b[^"]*">([^<]*)</.exec(html)?.[1]).toBe("Aarav Patel");
  });
  it("shows state as a word, the location, kind, item, plan progress and visit", () => {
    expect(html).toContain('data-testid="tile-state"');
    expect(html).toContain("Needs help");
    expect(html).toContain("In room");
    expect(html).toContain("Computer");
    expect(html).toContain("Two-digit addition");
    expect(html).toContain("2 of 5 plan items done");
    expect(html).toContain("6m on item");
    expect(html).toContain("visit 12m ago");
  });
  it("a finished plan and a never-visited student read plainly", () => {
    const done = renderToStaticMarkup(h(ConsoleTileButton, { tile: tile({ state: "done", current: null, minutesOnItem: null, minutesSinceVisit: null, help: null, location: "unknown" }), selected: false, onOpen: () => undefined }));
    expect(done).toContain("Plan finished");
    expect(done).toContain("not visited yet");
    expect(done).toContain("Location unknown");
  });
  it("WF-6: active but not on the register says so; not here yet reads as a word, not On track", () => {
    const suggested = renderToStaticMarkup(h(ConsoleTileButton, { tile: tile({ state: "on_track", help: null, suggestPresent: true }), selected: false, onOpen: () => undefined }));
    expect(suggested).toContain("Here, not on the register");
    const away = renderToStaticMarkup(h(ConsoleTileButton, { tile: tile({ state: "away", reason: "Not here yet", help: null, minutesOnItem: null }), selected: false, onOpen: () => undefined }));
    expect(away).toContain("Not here yet");
    expect(away).not.toContain("On track");
    expect(away).not.toContain("Here, not on the register");
  });
});

describe("NeedsYouNow", () => {
  it("one row per student who needs you, help messages quoted, one action each", () => {
    const html = renderToStaticMarkup(
      h(NeedsYouNow, {
        tiles: [tile(), tile({ enrollmentId: "e2", studentName: "Leo Martin", state: "idle", reason: "Not active on the computer", help: null, location: "online", waitMinutes: 6 })],
        videoHref: "/dashboard/tutor/sessions/x/video",
        onOpen: () => undefined,
      }),
    );
    expect(html).toContain("Needs you now");
    expect(html).toContain("“I don&#x27;t get carrying the 1”");
    expect(html).toContain("Needs help · 4 min");
    expect(html).toContain("Idle · 6 min");
    expect(html).toContain("Go to seat");
    expect(html).toContain('href="/dashboard/tutor/sessions/x/video"');
    expect(html).toContain("Join video");
  });
  it("WF-8: a student waiting for a tutor-led item reads 'Waiting for you · N min'", () => {
    const html = renderToStaticMarkup(
      h(NeedsYouNow, { tiles: [tile({ state: "waiting", reason: "Waiting for you", help: null, waitMinutes: 12, current: { kind: "TUTOR_LED", title: "Fractions with you" } })], videoHref: null, onOpen: () => undefined }),
    );
    expect(html).toContain("Waiting for you · 12 min");
    expect(html).not.toContain("Nobody needs you right now.");
  });
  it("says when nobody is waiting", () => {
    expect(renderToStaticMarkup(h(NeedsYouNow, { tiles: [], videoHref: null, onOpen: () => undefined }))).toContain("Nobody needs you right now.");
  });
});

describe("RoomAtAGlance", () => {
  it("legend has words and counts, plus where students are and the average wait", () => {
    const html = renderToStaticMarkup(h(RoomAtAGlance, { tiles: [tile(), tile({ enrollmentId: "e2", state: "on_track", location: "online", help: null, waitMinutes: null })] }));
    expect(html).toContain("Room at a glance");
    expect(html).toMatch(/Needs help[^]*?>1</);
    expect(html).toMatch(/On track[^]*?>1</);
    expect(html).toContain("1 in room");
    expect(html).toContain("1 online");
    expect(html).toContain("Avg wait 4m");
  });
});

it("sessionTimesLabel: times in the centre zone and where", () => {
  expect(sessionTimesLabel({ startTime: start, endTime: at(90), sessionMode: "HYBRID", physicalLocation: "Room 2" }, "Australia/Sydney")).toBe("4:00 – 5:30 pm · Room 2 + Online");
  expect(sessionTimesLabel({ startTime: start, endTime: null, sessionMode: "ONLINE", physicalLocation: null }, "Australia/Sydney")).toBe("4:00 pm · Online");
});

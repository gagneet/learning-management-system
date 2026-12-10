// @featuretrace:parent-sessions — R2-10: parent pages tell the truth without a reload (session rows, levels, words, menu).
// Layer: test
// Data flow: tests → sessionRows · ParentSessionsView · completionsAtLevel · subjectName · ticket type words · ParentNav (centre-scoped)
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { groupByDay, sessionRows, type SessionInput } from "@/lib/parent-sessions";
import { completionsAtLevel, subjectName } from "@/lib/parent-overview";
import { SUBJECT_LABEL } from "@/lib/subjects";
import { ticketTypeOptions, ticketTypeWord } from "@/components/tickets/ticketUi";
import { ParentSessionsView } from "@/app/dashboard/parent/sessions/ParentSessionsView";
import ParentNav from "@/components/shell/ParentNav";
import ConsentSettings from "@/components/tutoring/ConsentSettings";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/dashboard/parent/tickets" }));
vi.mock("@/components/NotificationBell", () => ({ default: () => null }));

const TZ = "Australia/Sydney";
const NOW = new Date("2026-12-09T05:20:00Z"); // Wed 9 Dec, 4:20 PM AEDT
const row = (over: Partial<SessionInput> = {}): SessionInput => ({
  id: "se1", title: "Maths", startTime: new Date("2026-12-10T05:00:00Z"), endTime: new Date("2026-12-10T06:00:00Z"),
  status: "SCHEDULED", sessionMode: "HYBRID", tutorName: "Priya", attendance: null, meetingLink: null, ...over,
});
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

describe("session rows (R2-10 #3, #4)", () => {
  it("#3 positive: a hybrid session without a meeting link says online joining isn't set up", () => {
    expect(sessionRows([row()], NOW, TZ)[0].onlineNote).toBe("Online joining isn't set up for this session");
    expect(sessionRows([row({ meetingLink: "https://meet" })], NOW, TZ)[0].onlineNote).toBeNull();
    expect(sessionRows([row({ sessionMode: "PHYSICAL" })], NOW, TZ)[0].onlineNote).toBeNull();
  });
  it("#4 positive: the session running now is 'Happening now', listed with the upcoming ones, not 'Not marked'", () => {
    const live = sessionRows([row({ startTime: new Date("2026-12-09T05:00:00Z"), endTime: new Date("2026-12-09T06:00:00Z"), status: "LIVE" })], NOW, TZ)[0];
    expect(live.status?.label).toBe("Happening now");
    expect(live.upcoming).toBe(true);
    expect(live.canReport).toBe(false);
  });
  it("#4 edge: after its end the same session is 'Not marked' until the register is taken", () => {
    const done = sessionRows([row({ startTime: new Date("2026-12-09T03:00:00Z"), endTime: new Date("2026-12-09T04:00:00Z"), status: "COMPLETED" })], NOW, TZ)[0];
    expect(done.status?.label).toBe("Not marked");
    expect(done.upcoming).toBe(false);
  });
});

describe("take back names its session (R2-10 #2)", () => {
  it("positive: two notices on the page get different accessible names", () => {
    const rows = sessionRows(
      [row({ attendance: "PENDING", parentNotice: "LATE", lateMinutes: 10 }), row({ id: "se2", title: "English", startTime: new Date("2026-12-11T05:00:00Z"), attendance: "ABSENT" })],
      NOW, TZ,
    );
    const html = renderToStaticMarkup(h(ParentSessionsView, { v: { child: { id: "s1", first: "Jane" }, upcoming: groupByDay(rows, NOW, TZ), past: [] } }));
    const names = [...html.matchAll(/aria-label="((?:Take back|Jane can come)[^"]*)"/g)].map((m) => m[1].replace(/&quot;/g, '"'));
    expect(names).toHaveLength(2);
    expect(names[0]).toMatch(/^Take back "Late ~10 min": Thu 10 Dec.*Maths$/);
    expect(names[1]).toMatch(/^Jane can come after all: Fri 11 Dec.*English$/);
  });
});

describe("levels list only this level (R2-10 #6)", () => {
  it("negative: lessons from the earlier level are not listed under the new one", () => {
    const list = [{ id: "a", lesson: { assessmentAgeId: "y3" } }, { id: "b", lesson: { assessmentAgeId: "y4" } }];
    expect(completionsAtLevel(list, "y4").map((c) => c.id)).toEqual(["b"]);
  });
});

describe("one subject word (R2-10 #7)", () => {
  it("positive: parents and students both read 'Maths'", () => {
    expect(subjectName("MATHEMATICS")).toBe("Maths");
    expect(SUBJECT_LABEL.MATHEMATICS).toBe("Maths");
    expect(subjectName("ENGLISH")).toBe("English");
  });
});

describe("ticket types (R2-10 #8)", () => {
  it("negative: a parent's filter offers only what a parent can raise; IT is capitalised for staff", () => {
    expect(ticketTypeOptions(true)).toEqual([["GENERAL", "Question"], ["COMPLAINT", "Complaint"]]);
    expect(ticketTypeOptions(false).map(([, w]) => w)).toEqual(["General", "IT", "Inventory", "Maintenance", "Complaint"]);
    expect(ticketTypeWord("IT", false)).toBe("IT");
  });
});

describe("parent menu (R2-10 #5)", () => {
  it("positive: tabs past the second fold into 'More' below 1200 px; the current tab marks 'More'", () => {
    const html = renderToStaticMarkup(h(ParentNav, { user: { name: "Robert", email: "r@x", role: "PARENT" }, kids: [], selectedId: null }));
    expect(html).toMatch(/<details[^>]*min-\[1200px\]:hidden/);
    expect(text(html)).toContain("More");
    expect(html).toMatch(/<summary[^>]*aria-current="page"|<summary[^>]*bg-\[var\(--role-pill\)\]/);
  });
});

describe("parent header on a phone and a tablet (review 3, mobile)", () => {
  const nav = () => renderToStaticMarkup(h(ParentNav, { user: { name: "Robert", email: "r@x", role: "PARENT" }, kids: [], selectedId: null }));
  const tabs = (html: string) => [...html.matchAll(/<li class="([^"]*)"><a[^>]*>([^<]+)<\/a><\/li>/g)];
  it("negative: below 768 px no tab sits in the top row, so the header never runs past a 390 px screen", () => {
    const top = tabs(nav()).filter(([, cls]) => cls.includes("shrink-0"));
    expect(top.length).toBeGreaterThan(0);
    for (const [, cls] of top) expect(cls).toMatch(/(^|\s)hidden(\s|$)/);
  });
  it("positive: on a tablet only Overview and Sessions show; every tab is in the menu at the width where it is hidden", () => {
    const html = nav();
    const top = tabs(html).filter(([, cls]) => cls.includes("shrink-0"));
    expect(top.filter(([cls]) => cls.includes("md:block")).map((m) => m[2])).toEqual(["Overview", "Sessions"]);
    const menu = tabs(html).filter(([, cls]) => !cls.includes("shrink-0"));
    expect(menu.map((m) => m[2])).toEqual(top.map((m) => m[2]));
    expect(menu.slice(0, 2).every(([, cls]) => cls.includes("md:hidden"))).toBe(true);
    expect(text(html)).toContain("Menu");
  });
  it("edge: the wide logo gives way to the small one below 640 px", () => {
    const html = nav();
    expect(html).toMatch(/<img[^>]*aetherlearn-favicon[^>]*sm:hidden|<img[^>]*sm:hidden[^>]*aetherlearn-favicon/);
  });
});

describe("permissions on a phone (review 3, mobile)", () => {
  it("positive: the words keep at least 15rem, so on a 390 px phone the switch drops below them instead of squeezing them", () => {
    const html = renderToStaticMarkup(h(ConsentSettings, { students: [{ id: "s1", name: "Ava", consents: { RECORDING: true, WORK_PHOTOS: false } }], timeZone: "UTC" }));
    const heading = html.indexOf('id="perm-s1-RECORDING"');
    const wrapper = html.slice(0, heading).match(/<div class="([^"]*)"><h2 $/)?.[1] ?? "";
    expect(wrapper).toMatch(/basis-60/);
    expect(wrapper).toMatch(/flex-1/);
  });
});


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
  it("positive: tabs past the fourth fold into 'More' below 1200 px; the current tab marks 'More'", () => {
    const html = renderToStaticMarkup(h(ParentNav, { user: { name: "Robert", email: "r@x", role: "PARENT" }, kids: [], selectedId: null }));
    expect(html).toMatch(/<details[^>]*min-\[1200px\]:hidden/);
    expect(text(html)).toContain("More");
    expect(html).toMatch(/<summary[^>]*aria-current="page"|<summary[^>]*bg-\[var\(--role-pill\)\]/);
  });
});

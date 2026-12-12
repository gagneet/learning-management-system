// @featuretrace:notifications — NOT-2: the bell's words, icons, severity and new-arrival announcement.
// Layer: test
// Data flow: tests → lib/notifications.ts (templates, severityWord, newArrivalsText) · components/NotificationBell.tsx (iconFor, NotificationItem) (global)
// Related: components/NotificationBell.tsx
//          lib/notifications.ts
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Bell } from "lucide-react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

import { TERMS } from "@/lib/curriculum/terms";
import { NOTIFICATION_TEMPLATES, newArrivalsText, severityWord, type Notification, type NotificationType } from "@/lib/notifications";
import { NotificationItem, iconFor } from "@/components/NotificationBell";

const TYPES = Object.keys(NOTIFICATION_TEMPLATES) as NotificationType[];
const EMOJI = /\p{Extended_Pictographic}/u;
const note = (over: Partial<Notification> = {}): Notification => ({
  id: "n1", type: "HELP_REQUEST", userId: "u1", title: "Help requested", message: "Sam needs help in Maths.",
  link: "/dashboard/tutor/help/h1", read: false, priority: "URGENT", createdAt: new Date("2026-12-10T01:00:00Z"), ...over,
});

describe("negative", () => {
  it("no title has an emoji or an exclamation mark, and every title is sentence case", () => {
    for (const t of TYPES) {
      const { title } = NOTIFICATION_TEMPLATES[t];
      expect(title, t).not.toMatch(EMOJI);
      expect(title, t).not.toContain("!");
      // Two-word product names from TERMS (e.g. "Level Test") keep their capitals.
      const rest = Object.values(TERMS).filter((term): term is string => typeof term === "string" && term.includes(" ")).reduce((acc, term) => acc.replaceAll(term, ""), title.slice(1));
      expect(rest, t).toBe(rest.replace(/\b([A-Z])(?=[a-z])/g, (c) => c.toLowerCase()));
    }
  });

  it("an unknown stored type falls back to the bell icon", () => {
    expect(iconFor("GOAL_ACHIEVED")).toBe(Bell);
  });

  it("LOW and MEDIUM carry no severity word", () => {
    expect(severityWord("LOW")).toBeNull();
    expect(severityWord("MEDIUM")).toBeNull();
  });
});

describe("positive", () => {
  it("every type has its own icon", () => {
    for (const t of TYPES) expect(iconFor(t), t).toBeTruthy();
    expect(iconFor("HELP_REQUEST")).not.toBe(Bell);
  });

  it("URGENT and HIGH say so in words", () => {
    expect(severityWord("URGENT")).toBe("Urgent");
    expect(severityWord("HIGH")).toBe("Soon");
    const html = renderToStaticMarkup(h(NotificationItem, { n: note(), onOpen: () => {} }));
    expect(html).toContain("Urgent");
    expect(html).toMatch(/<time[^>]*dateTime="2026-12-10T01:00:00.000Z"/i);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(html).not.toMatch(EMOJI);
  });

  it("announces new arrivals between polls", () => {
    expect(newArrivalsText(2, 3)).toBe("1 new notification");
    expect(newArrivalsText(0, 3)).toBe("3 new notifications");
  });
});

describe("edge", () => {
  it("no announcement on first load or when the count falls", () => {
    expect(newArrivalsText(null, 5)).toBe("");
    expect(newArrivalsText(5, 2)).toBe("");
    expect(newArrivalsText(3, 3)).toBe("");
  });

  it("an unread row is marked for screen readers, a read one is not", () => {
    expect(renderToStaticMarkup(h(NotificationItem, { n: note(), onOpen: () => {} }))).toContain("Unread");
    expect(renderToStaticMarkup(h(NotificationItem, { n: note({ read: true, priority: "LOW" }), onOpen: () => {} }))).not.toContain("Unread");
  });
});

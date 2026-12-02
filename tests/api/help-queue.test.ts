// @featuretrace:help-queue — Tutor help queue rows (template D): one link per row, the wait in words, never colour alone.
// Layer: test
// Related: components/help/HelpQueueRow.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import HelpQueueRow, { isLongWait } from "@/components/help/HelpQueueRow";

const NOW = new Date("2026-12-02T10:00:00Z");
const base = {
  id: "r1", status: "PENDING" as const, priority: "HIGH" as const, message: "Stuck on fractions", createdAt: new Date("2026-12-02T09:48:00Z"),
  student: { name: "Ava Smith" }, session: { title: "Maths group" }, exercise: { title: "Adding fractions" },
};
const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

describe("help queue row", () => {
  it("is one link to the request, with the student, the wait and the message", () => {
    const html = renderToStaticMarkup(h(HelpQueueRow, { r: base, href: "/dashboard/tutor/help/r1", selected: false, now: NOW, tz: "Australia/Sydney" }));
    expect(count(html, /<a\b/g)).toBe(1);
    expect(html).toContain('href="/dashboard/tutor/help/r1"');
    expect(html).toContain("Ava Smith");
    expect(html).toContain("12 min");
    expect(html).toContain("Stuck on fractions");
    expect(html).toContain("Waiting");
    expect(html).toContain("high priority");
    expect(html).toContain("Maths group · Adding fractions");
    expect(html).not.toContain("aria-current");
  });

  it("marks the selected row, and says when a request has no message", () => {
    const html = renderToStaticMarkup(h(HelpQueueRow, { r: { ...base, message: null, exercise: null }, href: "/x", selected: true, now: NOW, tz: "UTC" }));
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("No message — just asked for help.");
  });

  it("a closed request shows when it was asked, not a wait", () => {
    const html = renderToStaticMarkup(h(HelpQueueRow, { r: { ...base, status: "RESOLVED" }, href: "/x", selected: false, now: NOW, tz: "UTC" }));
    expect(html).toContain("<time");
    expect(html).toContain("Helped");
    expect(html).not.toContain("waiting");
  });

  it("a wait of 5 minutes or more is long", () => {
    expect(isLongWait(4 * 60_000)).toBe(false);
    expect(isLongWait(5 * 60_000)).toBe(true);
  });
});

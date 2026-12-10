// @featuretrace:student-news — NOT-6: the News card on the student Home (ages 5–13) shows the student's own unread notices and marks them read.
// Layer: test
// Data flow: tests → lib/student-news.ts (takeStudentNews, mocked prisma) · components/student-home/NewsCard.tsx (global)
// Related: lib/student-news.ts
//          components/student-home/NewsCard.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/lib/prisma", () => ({
  prisma: { notification: { findMany: vi.fn(), updateMany: vi.fn() } },
}));

import { prisma } from "@/lib/prisma";
import { NEWS_CAP, takeStudentNews, type NewsItem } from "@/lib/student-news";
import NewsCard from "@/components/student-home/NewsCard";

const findMany = vi.mocked(prisma.notification.findMany);
const updateMany = vi.mocked(prisma.notification.updateMany);

const item = (over: Partial<NewsItem> = {}): NewsItem => ({
  id: "n1", type: "ACHIEVEMENT_EARNED", title: "Badge earned", message: 'You earned the "Reader" badge.',
  link: "/dashboard/student/achievements", ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  updateMany.mockResolvedValue({ count: 0 });
});

describe("negative", () => {
  it("asks only for the student's own unread rows", async () => {
    findMany.mockResolvedValue([item()] as never);
    await takeStudentNews("stu1", "tier1");
    const where = findMany.mock.calls[0][0]?.where;
    expect(where).toEqual({ userId: "stu1", read: false });
    expect(updateMany.mock.calls[0][0]?.where).toMatchObject({ userId: "stu1" });
  });

  it("students 14 and over get no card: nothing read, nothing marked (they have the bell)", async () => {
    expect(await takeStudentNews("stu1", "tier3")).toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("no unread notices: no card, nothing marked", async () => {
    findMany.mockResolvedValue([]);
    expect(await takeStudentNews("stu1", "tier2")).toEqual([]);
    expect(updateMany).not.toHaveBeenCalled();
    expect(renderToStaticMarkup(h(NewsCard, { items: [], tier: "tier1" }))).toBe("");
  });
});

describe("positive", () => {
  it("returns unread notices newest first and marks exactly those read", async () => {
    findMany.mockResolvedValue([item({ id: "a" }), item({ id: "b" })] as never);
    const got = await takeStudentNews("stu1", "tier1");
    expect(got.map((n) => n.id)).toEqual(["a", "b"]);
    expect(findMany.mock.calls[0][0]?.orderBy).toEqual({ createdAt: "desc" });
    expect(updateMany).toHaveBeenCalledWith({ where: { id: { in: ["a", "b"] }, userId: "stu1", read: false }, data: { read: true } });
  });

  it("the 5–8 card is picture-led, links each notice and cheers a badge", () => {
    const html = renderToStaticMarkup(h(NewsCard, { items: [item()], tier: "tier1" }));
    expect(html).toContain('href="/dashboard/student/achievements"');
    expect(html).toContain("<svg");
    expect(html).toContain("Well done!");
    expect(html).toContain("You earned the");
  });

  it("the 9–13 card is a plain list with no cheer", () => {
    const html = renderToStaticMarkup(h(NewsCard, { items: [item()], tier: "tier2" }));
    expect(html).toContain("News");
    expect(html).toContain("<li");
    expect(html).not.toContain("Well done!");
  });
});

describe("edge", () => {
  it(`takes at most ${NEWS_CAP}; the rest stay unread for next time`, async () => {
    findMany.mockResolvedValue([item({ id: "a" }), item({ id: "b" }), item({ id: "c" })] as never);
    await takeStudentNews("stu1", "tier2");
    expect(findMany.mock.calls[0][0]?.take).toBe(NEWS_CAP);
    expect(updateMany.mock.calls[0][0]?.where).toMatchObject({ id: { in: ["a", "b", "c"] } });
  });

  it("a notice with no link (or not an in-app path) shows as text, not a link", () => {
    const html = renderToStaticMarkup(h(NewsCard, {
      items: [item({ id: "x", link: null }), item({ id: "y", link: "https://evil.example" })], tier: "tier1",
    }));
    expect(html).not.toContain("<a");
    expect(html).toContain("You earned the");
  });

  it("no cheer on a notice that is not good news", () => {
    const html = renderToStaticMarkup(h(NewsCard, { items: [item({ type: "SESSION_REPORT_READY", title: "Session report ready" })], tier: "tier1" }));
    expect(html).not.toContain("Well done!");
  });
});

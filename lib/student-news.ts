// @featuretrace:student-news — NOT-6: the News card on the student Home (ages 5–13): the student's own unread notices, marked read when shown.
// Layer: service
// Data flow: app/dashboard/student/page.tsx (session user id) → takeStudentNews → prisma.notification (own rows only; global) → NewsCard
// Related: components/student-home/NewsCard.tsx
//          lib/notifications-db.ts (writes the rows)
// Tests: tests/api/student-news.test.ts
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { StudentTier } from "@/lib/student-band";

/** A few at most: the rest stay unread for the next visit. */
export const NEWS_CAP = 3;

const NEWS_SELECT = { id: true, type: true, title: true, message: true, link: true } satisfies Prisma.NotificationSelect;
export type NewsItem = Prisma.NotificationGetPayload<{ select: typeof NEWS_SELECT }>;

/**
 * The newest unread notices for the News card, marked read in the same step (shown = read).
 * Students 14+ have the bell, so they get none here. Marks only the rows returned; safe to repeat.
 */
export async function takeStudentNews(userId: string, tier: StudentTier): Promise<NewsItem[]> {
  if (tier === "tier3") return [];
  const items = await prisma.notification.findMany({
    where: { userId, read: false },
    orderBy: { createdAt: "desc" },
    take: NEWS_CAP,
    select: NEWS_SELECT,
  });
  if (items.length > 0) {
    await prisma.notification.updateMany({ where: { id: { in: items.map((n) => n.id) }, userId, read: false }, data: { read: true } });
  }
  return items;
}

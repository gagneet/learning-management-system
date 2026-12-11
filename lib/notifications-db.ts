// @featuretrace:notifications — NOT-1: the one server path that writes notification rows (template title, message, link, priority).
// Layer: service
// Data flow: routes, lib services, scheduled jobs → notify / notifyAll → prisma.notification rows (global; callers pass recipients from their own centre)
//            NOT-10: the item dealt with → settleNotifications → those rows read for everyone told (global; matched by the item's id)
// Related: lib/notifications.ts (templates, client-safe; SETTLED_TYPES)
//          lib/help-requests-db.ts (help requests raised and moved on)
// Tests: tests/api/notifications-helper.test.ts
//        tests/api/notifications-settle.test.ts
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createNotification, type NotificationData, type NotificationRow, type NotificationType, type SettledType } from "@/lib/notifications";

function toRow(n: NotificationRow): Prisma.NotificationCreateManyInput {
  return { type: n.type, userId: n.userId, title: n.title, message: n.message, link: n.link, priority: n.priority, read: false, data: { ...n.data } };
}

/**
 * Tells one person. `stored` replaces the template data kept on the row (ids for re-rendering) when given.
 * Never throws: the action that caused it has already happened, so a failure is logged and returns 0.
 */
export async function notify(type: NotificationType, userId: string, data: NotificationData, stored?: NotificationData): Promise<number> {
  const n = createNotification(type, userId, data);
  try {
    await prisma.notification.create({ data: toRow(stored ? { ...n, data: stored } : n) });
    return 1;
  } catch (e) {
    console.error(`Notification ${type} failed:`, e);
    return 0;
  }
}

/** Writes several rows (built with createNotification) in one call. Never throws; returns how many were written. */
export async function notifyAll(rows: NotificationRow[]): Promise<number> {
  if (rows.length === 0) return 0;
  try {
    return (await prisma.notification.createMany({ data: rows.map(toRow) })).count;
  } catch (e) {
    console.error("Notifications failed:", e);
    return 0;
  }
}

/** Any client with `notification.updateMany`: the app's, or a transaction's (so the item and its notices change together). */
export type SettleDb = { notification: Pick<Prisma.TransactionClient["notification"], "updateMany"> };

/**
 * NOT-10: the item these notices asked about has been dealt with, so they are marked read and settled (the bell shows
 * "Done") for every person told, including any who had already read them. Not deleted: the bell keeps them as history. Matched on the type and the item's id kept in the row's data under `key`.
 * Only SETTLED_TYPES: information is never read for the reader. Throws (inside a transaction the change rolls back with it).
 */
export async function settleNotifications(type: SettledType, key: string, ids: readonly string[], db: SettleDb = prisma): Promise<number> {
  if (ids.length === 0) return 0;
  const { count } = await db.notification.updateMany({
    where: { type, settledAt: null, OR: ids.map((id) => ({ data: { path: [key], equals: id } })) },
    data: { read: true, settledAt: new Date() },
  });
  return count;
}

// @featuretrace:notifications — The bell's API: read and clear your own notifications. NOT-1: no POST (rows come only from lib/notifications-db.ts).
// Layer: router
// Data flow: components/NotificationProvider.tsx → GET / DELETE /api/notifications → prisma.notification (own rows only; global)
// Related: lib/notifications-db.ts
// Tests: tests/api/notifications-helper.test.ts, tests/api/notifications-poll.test.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

/** AUD-performance-6: only what NotificationBell shows; `data`, `userId` and `updatedAt` stay on the server. */
const BELL_SELECT = {
  id: true, type: true, title: true, message: true, link: true,
  read: true, priority: true, createdAt: true, settledAt: true,
} satisfies Prisma.NotificationSelect;

// GET /api/notifications - Fetch user's notifications
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: BELL_SELECT,
    });

    return NextResponse.json({
      notifications,
      count: notifications.length,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

// DELETE /api/notifications - Clear all notifications
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await prisma.notification.deleteMany({
      where: { userId: session.user.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    return NextResponse.json(
      { error: 'Failed to clear notifications' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { centreTimezone, zonedTimeToUtc } from '@/lib/academic/route-helpers';

const MAX_RANGE_DAYS = 93;

// GET /api/sessions/by-date?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'startDate and endDate are required' },
        { status: 400 }
      );
    }

    const dateRe = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRe.test(startDate) || !dateRe.test(endDate)) {
      return NextResponse.json(
        { error: 'startDate and endDate must be YYYY-MM-DD' },
        { status: 400 }
      );
    }

    // Interpret the dates as calendar days in the centre's timezone
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const [ey, em, ed] = endDate.split('-').map(Number);
    const tz = await centreTimezone(session.user.centerId);
    const start = zonedTimeToUtc(sy, sm - 1, sd, 0, 0, tz);
    const end = new Date(zonedTimeToUtc(ey, em - 1, ed + 1, 0, 0, tz).getTime() - 1);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
      return NextResponse.json({ error: 'Invalid date range' }, { status: 400 });
    }
    if (end.getTime() - start.getTime() > MAX_RANGE_DAYS * 24 * 60 * 60 * 1000) {
      return NextResponse.json(
        { error: `Date range cannot exceed ${MAX_RANGE_DAYS} days` },
        { status: 400 }
      );
    }

    // Build query based on user role
    const whereClause: any = {
      startTime: {
        gte: start,
        lte: end,
      },
    };

    // Filter by tutor for TEACHER role
    if (session.user.role === 'TEACHER') {
      whereClause.tutorId = session.user.id;
    } else if (session.user.role === 'STUDENT') {
      whereClause.studentEnrollments = { some: { studentId: session.user.id } };
    } else if (session.user.role === 'PARENT') {
      whereClause.studentEnrollments = { some: { student: { parentId: session.user.id } } };
    } else if (session.user.role === 'FINANCE_ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Filter by centre for non-SUPER_ADMIN
    if (session.user.role !== 'SUPER_ADMIN') {
      whereClause.centreId = session.user.centerId;
    }

    const sessions = await prisma.session.findMany({
      where: whereClause,
      include: {
        tutor: {
          select: {
            name: true,
            email: true,
          },
        },
        studentEnrollments: {
          // Students/parents only see their own enrolment rows, not classmates'
          where:
            session.user.role === 'STUDENT'
              ? { studentId: session.user.id }
              : session.user.role === 'PARENT'
                ? { student: { parentId: session.user.id } }
                : undefined,
          select: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            course: {
              select: {
                title: true,
                slug: true,
              },
            },
          },
        },
        _count: {
          select: {
            studentEnrollments: true,
            attendanceRecords: true,
          },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    return NextResponse.json({
      sessions,
      count: sessions.length,
    });
  } catch (error) {
    console.error('Error fetching sessions by date:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}

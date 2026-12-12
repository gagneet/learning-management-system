import { awardBadgesFor } from '@/lib/rewards/badges';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { clientIp } from '@/lib/request-ip';
import { ensureCatchUpForAbsence, withdrawCatchUpForAttendance } from '@/lib/catchups';
import { AttendanceStatus, Role, type AttendanceRecord } from '@prisma/client';

/**
 * POST /api/academic/attendance/bulk
 *
 * Mark attendance for multiple students in a session
 * Auto-generates CatchUpPackage when marking student as ABSENT (while the session is LIVE: when it ends, WF-6)
 *
 * Body: {
 *   sessionId: string,
 *   attendanceRecords: [
 *     {
 *       studentId: string,
 *       status: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED',
 *       notes?: string
 *     }
 *   ]
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // The session's tutor, or (WF-3b: completing a wrap-up) a centre leader of the same centre
    const leader = session.user.role === 'CENTER_ADMIN' || session.user.role === 'CENTER_SUPERVISOR';
    if (session.user.role !== 'TEACHER' && !leader) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { sessionId, attendanceRecords } = body;

    if (!sessionId || !attendanceRecords || !Array.isArray(attendanceRecords)) {
      return NextResponse.json(
        { error: 'sessionId and attendanceRecords array are required' },
        { status: 400 }
      );
    }

    // Verify session exists and belongs to tutor
    const sessionData = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        studentEnrollments: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
              },
            },
            course: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
    });

    if (!sessionData) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    if (leader ? sessionData.centreId !== session.user.centerId : sessionData.tutorId !== session.user.id) {
      return NextResponse.json({ error: 'Not authorized for this session' }, { status: 403 });
    }

    const results = {
      created: [] as AttendanceRecord[],
      catchUpsGenerated: [] as { catchUpPackageId: string; studentId: string; studentName: string | null }[],
      catchUpsWithdrawn: [] as { catchUpPackageId: string; studentId: string; studentName: string | null }[],
      errors: [] as { studentId: string | undefined; error: string }[],
      catchUpsAtEnd: 0,
    };

    // Process each attendance record
    for (const record of attendanceRecords) {
      try {
        const { studentId, status, notes } = record;

        if (!studentId || !Object.values(AttendanceStatus).includes(status)) {
          results.errors.push({
            studentId,
            error: 'studentId and a valid status are required',
          });
          continue;
        }

        // Check if student is enrolled in this session
        const enrollment = sessionData.studentEnrollments.find(
          (e) => e.studentId === studentId
        );

        if (!enrollment) {
          results.errors.push({
            studentId,
            error: 'Student not enrolled in this session',
          });
          continue;
        }

        // Create or update attendance record
        const attendanceRecord = await prisma.attendanceRecord.upsert({
          where: {
            sessionId_studentId: {
              sessionId,
              studentId,
            },
          },
          create: {
            sessionId,
            studentId,
            status,
            notes,
            markedAt: new Date(),
            markedById: session.user.id,
            centreId: sessionData.centreId,
          },
          update: {
            status,
            notes,
            markedAt: new Date(),
            markedById: session.user.id,
          },
        });

        results.created.push(attendanceRecord);

        // WF-6: while the session is LIVE the student may still arrive; the catch-up is made when it ends.
        if (status === 'ABSENT' && sessionData.status === 'LIVE') results.catchUpsAtEnd += 1;
        else if (status === 'ABSENT') {
          const catchUpPackage = await ensureCatchUpForAbsence(attendanceRecord.id);
          if (catchUpPackage) {
            results.catchUpsGenerated.push({
              catchUpPackageId: catchUpPackage.id,
              studentId,
              studentName: enrollment.student.name,
            });

            await createAuditLog({
              userId: session.user.id,
              userName: session.user.name || session.user.email || "Unknown",
              userRole: session.user.role as Role,
              action: 'CREATE',
              resourceType: 'CatchUpPackage',
              resourceId: catchUpPackage.id,
              beforeState: null,
              afterState: { studentId, sessionId, status: catchUpPackage.status },
              centreId: sessionData.centreId,
              ipAddress: clientIp(request),
            });
          }
        }

        // WF-6: marked away, then arrived. Present or Late withdraws the untouched catch-up made for the absence.
        if (status === 'PRESENT' || status === 'LATE') {
          const withdrawn = await withdrawCatchUpForAttendance(attendanceRecord.id);
          if (withdrawn) {
            results.catchUpsWithdrawn.push({ catchUpPackageId: withdrawn.id, studentId, studentName: enrollment.student.name });
            await createAuditLog({
              userId: session.user.id,
              userName: session.user.name || session.user.email || "Unknown",
              userRole: session.user.role as Role,
              action: 'DELETE',
              resourceType: 'CatchUpPackage',
              resourceId: withdrawn.id,
              beforeState: { studentId, sessionId, status: withdrawn.status },
              afterState: null,
              centreId: sessionData.centreId,
              ipAddress: clientIp(request),
            });
          }
        }

        // Log attendance marking
        await createAuditLog({
          userId: session.user.id,
          userName: session.user.name || session.user.email || "Unknown",
          userRole: session.user.role as Role,
          action: 'CREATE',
          resourceType: 'AttendanceRecord',
          resourceId: attendanceRecord.id,
          beforeState: null,
          afterState: { sessionId, studentId, status },
          centreId: sessionData.centreId,
          ipAddress: clientIp(request),
        });
        // R2-6: a session attended can earn the sessions badge.
        if (status === 'PRESENT' || status === 'LATE') await awardBadgesFor(studentId, sessionData.centreId);
      } catch (error: unknown) {
        console.error('Error marking attendance record:', error);
        results.errors.push({
          studentId: record.studentId,
          error: 'Failed to record attendance',
        });
      }
    }

    return NextResponse.json({
      success: true,
      results: {
        totalProcessed: attendanceRecords.length,
        successful: results.created.length,
        failed: results.errors.length,
        catchUpsGenerated: results.catchUpsGenerated.length,
        catchUpsWithdrawn: results.catchUpsWithdrawn.length,
        catchUpsAtEnd: results.catchUpsAtEnd,
      },
      details: results,
    });
  } catch (error: unknown) {
    console.error('Error marking attendance:', error);
    return NextResponse.json(
      { error: 'Failed to mark attendance' },
      { status: 500 }
    );
  }
}

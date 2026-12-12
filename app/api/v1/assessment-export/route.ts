import { TuitionSubject, type Role } from "@prisma/client";
import { createAuditLog } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { studentReadWhere } from "@/lib/tutor-student-access";
import { centreTimezone, isOneOf } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { ageOneDecimal } from "@/lib/profile-rules";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasPermission(session, Permissions.ASSESSMENT_GRID_VIEW)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);
  const subjectFilter = searchParams.get("subject");
  const statusFilter = searchParams.get("status");

  if (subjectFilter && !isOneOf(TuitionSubject, subjectFilter)) {
    return NextResponse.json({ error: "Invalid subject" }, { status: 400 });
  }
  if (statusFilter && !["ACTIVE", "PROMOTION_PENDING", "ARCHIVED"].includes(statusFilter)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    const placements = await prisma.studentAgeAssessment.findMany({
      where: {
        centreId:
          user.role !== "SUPER_ADMIN" ? (user.centerId ?? undefined) : undefined,
        status: statusFilter ?? { not: "ARCHIVED" },
        subject: subjectFilter ? (subjectFilter as TuitionSubject) : undefined,
        // The same students the grid shows (a tutor only their own while the centre says so, AUD-logic-3).
        student: await studentReadWhere(user),
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            dateOfBirth: true,
            academicProfile: { select: { chronologicalAge: true } },
          },
        },
        currentAge: {
          select: {
            displayLabel: true,
            australianYear: true,
            ageYear: true,
          },
        },
        initialAge: { select: { displayLabel: true } },
        placedBy: { select: { name: true } },
        // Each row's dates on its own centre's calendar (a super admin exports every centre).
        centre: { select: { timezone: true } },
        _count: { select: { lessonCompletions: true, promotionAttempts: true } },
      },
      orderBy: [{ subject: "asc" }, { student: { name: "asc" } }],
    });

    // Build CSV header row
    const headers = [
      "Student Name",
      "Email",
      "Date of Birth",
      "Chronological Age",
      "Subject",
      "Current Level",
      "Australian Year",
      "Initial Level",
      "Lessons Completed",
      "Ready for Promotion",
      "Status",
      "Promotion Attempts",
      "Placed By",
      "Placed At",
      "Last Updated",
    ];

    const now = new Date();
    const timeZone = await centreTimezone(user.centerId);
    const rows = placements.map((p) => {
      const dob = p.student.dateOfBirth;
      const chronoAge =
        p.student.academicProfile?.chronologicalAge ??
        ageOneDecimal(dob, now, timeZone) ??
        "";

      return [
        p.student.name ?? "",
        p.student.email,
        // A birth date is a calendar date stored at UTC midnight: read it in UTC so no zone moves it a day.
        dob ? formatInZone(dob, "UTC", "numericDate") : "",
        chronoAge,
        p.subject,
        p.currentAge.displayLabel,
        p.currentAge.australianYear ?? "",
        p.initialAge?.displayLabel ?? "",
        p.lessonsCompleted,
        p.readyForPromotion ? "Yes" : "No",
        p.status,
        p._count.promotionAttempts,
        p.placedBy?.name ?? "",
        formatInZone(p.placedAt, p.centre.timezone, "numericDate"),
        formatInZone(p.updatedAt, p.centre.timezone, "numericDate"),
      ]
        .map((v) => {
          // Neutralise spreadsheet formula injection (=, +, -, @, tab, CR) from user-entered text
          const text = String(v).replace(/^([=+\-@\t\r])/, "'$1");
          return `"${text.replace(/"/g, '""')}"`;
        })
        .join(",");
    });

    const csv = [headers.join(","), ...rows].join("\n");
    const filename = `assessment-export-${new Date().toISOString().slice(0, 10)}.csv`;

    // AUD-security-9 (C-L13): a bulk export of names, emails and birth dates is recorded (who, when, how many rows).
    await createAuditLog({
      userId: user.id,
      userName: user.name || user.email || "Unknown",
      userRole: user.role as Role,
      action: "CREATE",
      resourceType: "AssessmentExport",
      resourceId: filename,
      afterState: { rows: rows.length, subject: subjectFilter, status: statusFilter },
      centreId: user.centerId,
      ipAddress: clientIp(request),
    });

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Error generating assessment export:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

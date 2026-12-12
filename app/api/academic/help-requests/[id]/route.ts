// @featuretrace:help-request — Read one help request; staff move it along / reply, the student can cancel.
// Layer: router
// Data flow: detail page / console → PATCH {status?, responseText?} → ALLOWED_TRANSITIONS → moveHelpRequests → HelpRequest + settled notices + AuditEvent (centre-scoped)
// Related: lib/help-requests.ts, lib/help-requests-db.ts, components/help/HelpRequestActions.tsx
// @featuretrace:status-compare-and-set — AUD-security-4 (B-M3): the write is conditional on the status validated; 409 if it changed meanwhile.
// @featuretrace:tutor-student-scope — GET: canReadStudentRecord, else 404 (AUD-simplify-7).
// Layer: router
// Data flow: GET /api/academic/help-requests/[id] → canReadStudentRecord → HelpRequest (centre-scoped)
// Tests: tests/api/help-requests.test.ts, tests/api/status-compare-and-set.test.ts, tests/api/student-read-owner.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auditUpdate } from "@/lib/audit";
import { HelpRequestStatus, type HelpRequest, type Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { privacyFor } from "@/lib/centre-privacy";
import { ALLOWED_TRANSITIONS, HELP_STAFF_ROLES, MAX_HELP_REPLY } from "@/lib/help-requests";
import { moveHelpRequests } from "@/lib/help-requests-db";
import { canReadStudentRecord } from "@/lib/tutor-student-access";

// GET /api/v1/help-requests/:id - Get specific help request
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: helpRequestId } = await params;

  try {
    const helpRequest = await prisma.helpRequest.findUnique({
      where: { id: helpRequestId },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            centerId: true,
            parentId: true,
          },
        },
        enrollment: {
          select: {
            id: true,
            session: {
              select: {
                id: true,
                title: true,
                startTime: true,
                sessionMode: true,
                tutorId: true,
              },
            },
          },
        },
        resolvedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    if (!helpRequest) {
      return NextResponse.json(
        { success: false, error: "Help request not found" },
        { status: 404 }
      );
    }

    // The request's own centre (staff keep it after the student moves, UX-3); self, own child, or a tutor's own student
    // while the centre says so (canReadStudentRecord). Parents only when the centre allows it (default off). 404: don't
    // reveal that it exists.
    // AUD-security-9 (B-L3): staff outside the help roles (finance, the assessor) don't read requests either.
    const family = user.role === "STUDENT" || user.role === "PARENT";
    const readable =
      (family || HELP_STAFF_ROLES.includes(user.role)) &&
      (await canReadStudentRecord(user, helpRequest)) &&
      (user.role !== "PARENT" || (await privacyFor(helpRequest.centreId)).parentsSeeHelpRequests);
    if (!readable) {
      return NextResponse.json({ success: false, error: "Help request not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: helpRequest,
    });
  } catch (error) {
    console.error("Error fetching help request:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch help request" },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/help-requests/:id - Move a request along and/or reply
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: helpRequestId } = await params;

  try {
    const body: unknown = await request.json().catch(() => null);
    const { status, responseText } = (body && typeof body === "object" ? body : {}) as { status?: unknown; responseText?: unknown };

    if (status === undefined && responseText === undefined) {
      return NextResponse.json({ success: false, error: "Nothing to change" }, { status: 400 });
    }
    if (status !== undefined && !Object.values(HelpRequestStatus).includes(status as HelpRequestStatus)) {
      return NextResponse.json(
        { success: false, error: `Invalid status. Must be one of: ${Object.values(HelpRequestStatus).join(", ")}` },
        { status: 400 }
      );
    }
    if (responseText !== undefined && (typeof responseText !== "string" || responseText.length > MAX_HELP_REPLY)) {
      return NextResponse.json({ success: false, error: `Reply must be text of at most ${MAX_HELP_REPLY} characters` }, { status: 400 });
    }

    const existing = await prisma.helpRequest.findUnique({ where: { id: helpRequestId } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Help request not found" }, { status: 404 });
    }

    // Students can only cancel their own requests; staff act within their centre.
    if (user.role === "STUDENT") {
      if (existing.studentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if ((status !== undefined && status !== "CANCELLED") || responseText !== undefined) {
        return NextResponse.json({ error: "Students can only cancel help requests" }, { status: 403 });
      }
    } else if (!HELP_STAFF_ROLES.includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    } else if (user.role !== "SUPER_ADMIN" && existing.centreId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updateData: Partial<Pick<HelpRequest, "status" | "acknowledgedAt" | "resolvedById" | "resolvedAt" | "responseText">> = {};

    // Same status again (a double tap) changes nothing.
    if (status !== undefined && status !== existing.status) {
      const next = status as HelpRequestStatus;
      if (!ALLOWED_TRANSITIONS[existing.status].includes(next)) {
        return NextResponse.json(
          { success: false, error: `Cannot change status from ${existing.status} to ${next}` },
          { status: 400 }
        );
      }
      updateData.status = next;
      // "On my way" or "Helping now" — whichever comes first — is the acknowledge time (inbox response times).
      if (next === "ACKNOWLEDGED" || next === "IN_PROGRESS") {
        if (!existing.acknowledgedAt) updateData.acknowledgedAt = new Date();
        updateData.resolvedById = user.id;
      }
      if (next === "RESOLVED") {
        updateData.resolvedAt = new Date();
        if (!existing.resolvedById) updateData.resolvedById = user.id;
      }
    }

    if (typeof responseText === "string") {
      updateData.responseText = responseText.trim() || null;
      if (!existing.resolvedById && !updateData.resolvedById) updateData.resolvedById = user.id;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ success: true, data: existing });
    }

    // NOT-10: through moveHelpRequests, so a request leaving Waiting settles the tutor's notice in the same transaction.
    // AUD-security-4 (B-M3): compare-and-set on the status checked above, so a request cancelled or resolved meanwhile
    // (student cancel, end for one student, session expiry) is not reopened or overwritten.
    const moved = await prisma.$transaction((tx) => moveHelpRequests(tx, { id: helpRequestId, status: existing.status }, updateData));
    if (moved.length === 0) {
      return NextResponse.json({ success: false, error: "This help request changed meanwhile. Reload and try again." }, { status: 409 });
    }
    const helpRequest = await prisma.helpRequest.findUnique({
      where: { id: helpRequestId },
      include: {
        student: { select: { id: true, name: true, email: true } },
        enrollment: { select: { id: true, session: { select: { id: true, title: true, startTime: true } } } },
        resolvedBy: { select: { id: true, name: true, role: true } },
      },
    });

    await auditUpdate(user.id, user.name ?? "", user.role as Role, "HelpRequest", helpRequestId,
      Object.fromEntries(Object.keys(updateData).map((k) => [k, existing[k as keyof typeof updateData]])), updateData,
      existing.centreId, clientIp(request));

    return NextResponse.json({ success: true, data: helpRequest });
  } catch (error) {
    console.error("Error updating help request:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update help request" },
      { status: 500 }
    );
  }
}

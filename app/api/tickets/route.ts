// @featuretrace:parent-session — WF-14: POST with {sessionId, studentId} from a parent = "Ask about this session": own child only,
// server-written subject and context, assigned to the session's tutor (told by notification); parents limited to PARENT_TICKET_TYPES.
// Layer: router
// Data flow: AskAboutSession / TicketCreateForm → POST /api/tickets → Ticket (centre from the session) → Notification TICKET_ASKED → audit (centre-scoped)
// Related: lib/parent-session.ts, components/parent/AskAboutSession.tsx, components/tickets/ticketUi.ts
// Tests: tests/api/parent-session-ticket.test.ts
// @featuretrace:tutor-student-scope — Ask about this session: the own child through studentReadWhere (AUD-simplify-7).
// Layer: router
// Data flow: POST /api/tickets {sessionId, studentId} → studentReadWhere (PARENT) → enrolment (centre-scoped)
import { clientIp } from "@/lib/request-ip";
/**
 * Tickets API - Operations Support Ticketing System
 * 
 * GET /api/tickets - List tickets with filters
 * POST /api/tickets - Create a new ticket (all users can create)
 */

import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { getCentreIdForQuery, preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { Role, TicketPriority, TicketStatus, TicketType } from "@prisma/client";
import { isOneOf } from "@/lib/academic/route-helpers";
import { createWithUniqueNumber, errorToResponse } from "@/app/api/finance/_lib/shared";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { whenLabel } from "@/lib/parent-overview";
import { sessionTicketText } from "@/lib/parent-session";
import { notify } from "@/lib/notifications-db";
import { PARENT_TICKET_TYPES } from "@/components/tickets/ticketUi";
import { studentReadWhere } from "@/lib/tutor-student-access";

/** Longest question a parent sends with "Ask about this session" (the server adds a line naming the session). */
const ASK_MAX = 1500;

/**
 * GET /api/tickets
 * List tickets with filters
 * 
 * Query params:
 * - status: Filter by status (OPEN, IN_PROGRESS, RESOLVED, CLOSED, ESCALATED)
 * - type: Filter by type
 * - priority: Filter by priority
 * - assignedToId: Filter by assigned user
 * - createdById: Filter by creator
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check permissions
    const canViewAll = hasPermission(session, Permissions.TICKET_VIEW_ALL);
    const canViewOwn = hasPermission(session, Permissions.TICKET_VIEW_OWN);

    if (!canViewAll && !canViewOwn) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const centreId = getCentreIdForQuery(session, searchParams.get("centreId") || undefined);
    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const priority = searchParams.get("priority");
    const assignedToId = searchParams.get("assignedToId");
    const createdById = searchParams.get("createdById");

    // Build where clause
    const where: Prisma.TicketWhereInput = { centreId };

    if (status) {
      if (!isOneOf(TicketStatus, status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      where.status = status;
    }
    if (type) {
      if (!isOneOf(TicketType, type)) return NextResponse.json({ error: "Invalid type" }, { status: 400 });
      where.type = type;
    }
    if (priority) {
      if (!isOneOf(TicketPriority, priority)) return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
      where.priority = priority;
    }
    if (assignedToId) where.assignedToId = assignedToId;
    if (createdById) where.createdById = createdById;

    // Users with VIEW_OWN can only see tickets they created or are assigned to
    if (canViewOwn && !canViewAll) {
      where.OR = [
        { createdById: session.user.id },
        { assignedToId: session.user.id },
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
      orderBy: [
        { priority: 'desc' }, // enum order LOW<MEDIUM<HIGH<URGENT, so desc = most urgent first
        { slaDueAt: 'asc' }, // Soonest due first
        { createdAt: 'desc' },
      ],
      take: 100,
    });

    return NextResponse.json({ tickets });
  } catch (error) {
    return errorToResponse(error, "fetching tickets");
  }
}

/**
 * POST /api/tickets
 * Create a new ticket
 * Anyone can create a ticket, including students
 * 
 * Body:
 * - title: string (required)
 * - description: string (required)
 * - type: TicketType (required)
 * - priority: TicketPriority (required)
 * - sessionId + studentId (WF-14, parents only): "Ask about this session". The server writes the subject and the opening line
 *   (child, session, tutor), assigns the ticket to the session's tutor and tells them. Parents may raise PARENT_TICKET_TYPES only.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Everyone can create tickets
    if (!hasPermission(session, Permissions.TICKET_CREATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as {
      subject?: string; title?: string; description?: string; type?: string; priority?: string; [key: string]: unknown;
    } | null;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    // Security: Prevent centreId injection
    preventCentreIdInjection(body);

    // Validate required fields
    let subject: string = body.subject || body.title || "";
    let description: string = body.description ?? "";
    if ((!subject && !body.sessionId) || !body.description || !body.type || !body.priority) {
      return NextResponse.json(
        { error: "Missing required fields: subject, description, type, priority" },
        { status: 400 }
      );
    }
    if (!isOneOf(TicketType, body.type) || !isOneOf(TicketPriority, body.priority)) {
      return NextResponse.json({ error: "Invalid type or priority" }, { status: 400 });
    }
    const type: TicketType = body.type;
    const priority: TicketPriority = body.priority;
    const isParent = session.user.role === "PARENT";
    // WF-14: IT, inventory and maintenance are the centre's own work, not something a family raises.
    if (isParent && !(PARENT_TICKET_TYPES as readonly TicketType[]).includes(type)) {
      return NextResponse.json({ error: "Parents can send a question or a complaint." }, { status: 403 });
    }

    // WF-14: "Ask about this session". Only the parent's own child, in a session of the parent's centre; anything else is not found.
    let assignedToId: string | null = null;
    let asked: { tutorId: string; studentName: string; sessionTitle: string; sessionDate: string } | null = null;
    if (body.sessionId !== undefined) {
      if (!isParent) return NextResponse.json({ error: "sessionId is for parents' questions" }, { status: 400 });
      if (typeof body.sessionId !== "string" || typeof body.studentId !== "string" || typeof description !== "string") {
        return NextResponse.json({ error: "sessionId, studentId and description are required" }, { status: 400 });
      }
      description = description.trim();
      if (description.length < 10 || description.length > ASK_MAX) {
        return NextResponse.json({ error: `Write between 10 and ${ASK_MAX} characters.` }, { status: 400 });
      }
      // The parent's own child in their centre: studentReadWhere (AUD-simplify-7).
      const student = await prisma.user.findFirst({
        where: { AND: [await studentReadWhere(session.user), { id: body.studentId }] },
        select: { name: true },
      });
      const enrolment = student
        ? await prisma.studentSessionEnrollment.findUnique({
            where: { sessionId_studentId: { sessionId: body.sessionId, studentId: body.studentId } },
            select: { session: { select: { title: true, startTime: true, centreId: true, tutorId: true, tutor: { select: { name: true } } } } },
          })
        : null;
      if (!student || !enrolment || enrolment.session.centreId !== session.user.centerId) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      const s = enrolment.session;
      const when = whenLabel(s.startTime, await centreTimezone(s.centreId));
      const text = sessionTicketText({ child: student.name, title: s.title, when, tutor: s.tutor.name ?? "the tutor" });
      subject = text.subject;
      description = `${text.context}\n\n${description}`;
      assignedToId = s.tutorId;
      asked = { tutorId: s.tutorId, studentName: student.name, sessionTitle: s.title, sessionDate: when };
    }

    // Get SLA config for this ticket type and priority
    const slaConfig = await prisma.sLAConfig.findFirst({
      where: {
        centreId: session.user.centerId,
        ticketType: type,
        priority,
      },
    });

    // Calculate SLA due date
    const slaDueAt = slaConfig
      ? new Date(Date.now() + slaConfig.resolutionTimeHours * 60 * 60 * 1000)  // Convert hours to ms
      : new Date(Date.now() + 24 * 60 * 60 * 1000); // Default 24 hours

    // Generate ticket number (TICK-YYYY-<centre>-NNNN) and create the ticket
    const centreId = session.user.centerId;
    const ticket = await createWithUniqueNumber(
      "TICK",
      centreId,
      () => prisma.ticket.count({ where: { centreId } }),
      (ticketNumber) => prisma.ticket.create({
      data: {
        ticketNumber,
        subject,
        description,
        type,
        priority,
        status: "OPEN",
        assignedToId,
        slaDueAt,
        centreId,
        createdById: session.user.id,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }));

    // Audit log
    await auditCreate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "Ticket",
      ticket.id,
      {
        subject: ticket.subject,  // Correct field name
        type: ticket.type,
        priority: ticket.priority,
        status: ticket.status,
      },
      session.user.centerId,
      clientIp(request)
    );

    // The tutor hears about a parent's question straight away; the ticket is there either way.
    if (asked) {
      await notify("TICKET_ASKED", asked.tutorId, {
        parentName: session.user.name ?? "A parent",
        studentName: asked.studentName,
        sessionTitle: asked.sessionTitle,
        sessionDate: asked.sessionDate,
        ticketId: ticket.id,
      }, { ticketId: ticket.id });
    }

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    return errorToResponse(error, "creating ticket");
  }
}

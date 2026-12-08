// @featuretrace:parent-session — WF-14: a reply on a ticket tells whoever raised it (not for their own comment or an internal note).
// Layer: router
// Data flow: POST /api/tickets/[id]/comments → TicketComment → Notification TICKET_REPLY to the creator (centre-scoped)
// Related: app/api/tickets/route.ts, lib/notifications.ts
// Tests: tests/api/parent-session-ticket.test.ts
import { clientIp } from "@/lib/request-ip";
/**
 * Ticket Comments API
 * 
 * GET /api/tickets/[id]/comments - List comments for a ticket
 * POST /api/tickets/[id]/comments - Add a comment to a ticket
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess, preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { Role } from "@prisma/client";
import { errorToResponse } from "@/app/api/finance/_lib/shared";
import { createNotification } from "@/lib/notifications";

/** Where the person who raised a ticket reads it (WF-14: the reply notice links there). */
const TICKET_BASE: Partial<Record<Role, string>> = { PARENT: "/dashboard/parent/tickets", TEACHER: "/dashboard/tutor/tickets" };

/**
 * GET /api/tickets/[id]/comments
 * List comments for a ticket
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      select: { centreId: true, createdById: true, assignedToId: true },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    validateCentreAccess(session, ticket.centreId);

    const canViewAll = hasPermission(session, Permissions.TICKET_VIEW_ALL);
    const canViewOwn = hasPermission(session, Permissions.TICKET_VIEW_OWN);

    if (!canViewAll && !canViewOwn) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (canViewOwn && !canViewAll) {
      if (ticket.createdById !== session.user.id && ticket.assignedToId !== session.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const comments = await prisma.ticketComment.findMany({
      where: canViewAll ? { ticketId: id } : { ticketId: id, isInternal: false },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return NextResponse.json({ comments });
  } catch (error) {
    return errorToResponse(error, "fetching comments");
  }
}

/**
 * POST /api/tickets/[id]/comments
 * Add a comment to a ticket
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    preventCentreIdInjection(body);

    if (!body.text) {
      return NextResponse.json(
        { error: "Missing required field: text" },
        { status: 400 }
      );
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      select: { centreId: true, createdById: true, assignedToId: true, subject: true, createdBy: { select: { role: true } } },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    validateCentreAccess(session, ticket.centreId);

    const canViewAll = hasPermission(session, Permissions.TICKET_VIEW_ALL);
    const canViewOwn = hasPermission(session, Permissions.TICKET_VIEW_OWN);

    if (!canViewAll && !canViewOwn) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (canViewOwn && !canViewAll) {
      if (ticket.createdById !== session.user.id && ticket.assignedToId !== session.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const comment = await prisma.ticketComment.create({
      data: {
        ticketId: id,
        userId: session.user.id,
        userName: session.user.name || session.user.email || 'Unknown',
        text: body.text,
        isInternal: canViewAll ? Boolean(body.isInternal) : false,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    await auditCreate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "TicketComment",
      comment.id,
      {
        ticketId: id,
        text: comment.text,
        isInternal: comment.isInternal,
      },
      ticket.centreId,
      clientIp(request)
    );

    // WF-14: whoever raised the ticket hears about a reply (not their own comment, never an internal note).
    if (ticket.createdById !== session.user.id && !comment.isInternal) {
      const n = createNotification("TICKET_REPLY", ticket.createdById, {
        replierName: session.user.name ?? "The centre",
        subject: ticket.subject,
        ticketId: id,
        basePath: TICKET_BASE[ticket.createdBy.role] ?? "/dashboard/supervisor/tickets",
      });
      try {
        await prisma.notification.create({
          data: { type: n.type, userId: n.userId, title: n.title, message: n.message, link: n.link, priority: n.priority, data: { ticketId: id } },
        });
      } catch (e) {
        console.error("Ticket reply notification failed:", e);
      }
    }

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    return errorToResponse(error, "creating comment");
  }
}

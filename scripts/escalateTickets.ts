/**
 * Escalate unresolved tickets whose SLA deadline has passed.
 *
 * Schedule: daily 01:00 — `npm run job:escalateTickets`
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { createAuditLog } from "../lib/audit";

export async function escalateTickets(now = new Date()) {
  const overdue = await prisma.ticket.findMany({
    where: { slaDueAt: { lt: now }, status: { notIn: ["RESOLVED", "CLOSED", "ESCALATED"] } },
    select: { id: true, status: true, slaDueAt: true, centreId: true, ticketNumber: true },
  });

  let escalated = 0;
  let errors = 0;
  for (const ticket of overdue) {
    try {
      // Conditional update: skip if someone resolved/escalated it since we read it.
      const { count } = await prisma.ticket.updateMany({
        where: { id: ticket.id, status: ticket.status },
        data: { status: "ESCALATED", isOverdue: true },
      });
      if (count === 0) continue;
      escalated++;
      await createAuditLog({
        userId: "system",
        userName: "System",
        userRole: "SUPER_ADMIN",
        action: "ESCALATE",
        resourceType: "Ticket",
        resourceId: ticket.id,
        beforeState: { status: ticket.status },
        afterState: { status: "ESCALATED", isOverdue: true },
        centreId: ticket.centreId,
        metadata: {
          automated: true,
          reason: "SLA deadline exceeded",
          overdueMinutes: Math.floor((now.getTime() - ticket.slaDueAt.getTime()) / 60000),
        },
      });
    } catch (error) {
      errors++;
      console.error(`Failed to escalate ticket ${ticket.ticketNumber}:`, error);
    }
  }

  console.log(`Tickets: ${overdue.length} overdue, ${escalated} escalated, ${errors} errors`);
  return { escalated, errors, total: overdue.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  escalateTickets()
    .then((r) => process.exit(r.errors > 0 ? 1 : 0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}

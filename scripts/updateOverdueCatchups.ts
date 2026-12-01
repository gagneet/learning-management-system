/**
 * Mark catch-up packages past their due date as OVERDUE.
 *
 * Schedule: daily 03:00 — `npm run job:updateOverdueCatchups`
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";

export async function updateOverdueCatchups(now = new Date()) {
  const { count } = await prisma.catchUpPackage.updateMany({
    where: { dueDate: { lt: now }, status: { in: ["PENDING", "IN_PROGRESS"] } },
    data: { status: "OVERDUE" },
  });
  console.log(`Catch-ups marked OVERDUE: ${count}`);
  return { updated: count };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  updateOverdueCatchups()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

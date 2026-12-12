-- AUD-performance-6 (P-M9): the bell's poll reads one user's newest 50 notices every 30 s.
-- Plain CREATE INDEX, not CONCURRENTLY: Prisma runs the file as one script (CONCURRENTLY can't run in a
-- transaction block, and a failed one leaves an INVALID index to clean up by hand), and the table is small,
-- so the write lock lasts milliseconds. Revisit for a table of millions of rows.

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

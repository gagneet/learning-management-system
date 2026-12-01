// Centre overview for supervisors/admins/finance: money from invoices and payments, attendance from attendance
// records, tutor load from sessions, and students still waiting for a level placement.
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { centreTimezone, zonedParts, zonedTimeToUtc } from "@/lib/academic/route-helpers";
import { SupervisorDashboardClient } from "./SupervisorDashboardClient";

const PRESENT = new Set(["PRESENT", "LATE"]);

export default async function SupervisorDashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!["CENTER_SUPERVISOR", "CENTER_ADMIN", "FINANCE_ADMIN", "SUPER_ADMIN"].includes(user.role)) redirect("/dashboard");

  // SUPER_ADMIN sees every centre; everyone else only their own
  const centre: { centreId?: string } = user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId ?? "none" };
  const userCentre: Prisma.UserWhereInput = user.role === "SUPER_ADMIN" ? {} : { centerId: user.centerId ?? "none" };

  const tz = await centreTimezone(user.centerId);
  const now = zonedParts(new Date(), tz);
  const monthStart = zonedTimeToUtc(now.year, now.month, 1, 0, 0, tz);

  const [studentsCount, unplaced, tutors, outstanding, paidThisMonth, pendingRefunds, recentPayments, recentSessions] =
    await Promise.all([
      prisma.user.count({ where: { ...userCentre, role: "STUDENT" } }),
      prisma.user.findMany({
        where: { ...userCentre, role: "STUDENT", studentAgeAssessments: { none: { status: "ACTIVE" } } },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
        take: 10,
      }),
      prisma.user.findMany({
        where: { ...userCentre, role: "TEACHER" },
        select: {
          id: true,
          name: true,
          tutorSessions: {
            where: { startTime: { gte: monthStart } },
            select: { _count: { select: { studentEnrollments: true } } },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.invoice.aggregate({
        where: { ...centre, status: { in: ["SENT", "PARTIAL", "OVERDUE"] } },
        _sum: { balance: true },
        _count: true,
      }),
      prisma.payment.aggregate({ where: { ...centre, paymentDate: { gte: monthStart } }, _sum: { amount: true } }),
      prisma.refund.count({ where: { ...centre, status: "PENDING" } }),
      prisma.payment.findMany({
        where: centre,
        select: {
          id: true,
          amount: true,
          method: true,
          paymentDate: true,
          invoice: { select: { invoiceNumber: true, studentId: true } },
        },
        orderBy: { paymentDate: "desc" },
        take: 10,
      }),
      prisma.session.findMany({
        where: { ...centre, status: { in: ["COMPLETED", "LIVE"] } },
        select: {
          id: true,
          title: true,
          startTime: true,
          tutor: { select: { name: true } },
          _count: { select: { studentEnrollments: true } },
          attendanceRecords: { select: { status: true } },
        },
        orderBy: { startTime: "desc" },
        take: 20,
      }),
    ]);

  const payers = await prisma.user.findMany({
    where: { id: { in: [...new Set(recentPayments.map((p) => p.invoice.studentId))] } },
    select: { id: true, name: true },
  });
  const nameOf = new Map(payers.map((u) => [u.id, u.name ?? "Student"]));

  const attendanceTrends = recentSessions.map((s) => {
    const attended = s.attendanceRecords.filter((a) => PRESENT.has(a.status)).length;
    const totalExpected = s._count.studentEnrollments;
    return {
      id: s.id,
      title: s.title,
      tutorName: s.tutor.name ?? "Tutor",
      date: s.startTime.toISOString(),
      attended,
      totalExpected,
      rate: totalExpected > 0 ? (attended / totalExpected) * 100 : 0,
    };
  });
  const overallAttendanceRate = attendanceTrends.length
    ? attendanceTrends.reduce((sum, t) => sum + t.rate, 0) / attendanceTrends.length
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <main id="main-content" className="container mx-auto px-4 py-8 flex-1 scroll-mt-20">
        <h1 className="mb-6 text-3xl font-bold text-gray-900 dark:text-white">Centre overview</h1>
        <SupervisorDashboardClient
          data={{
            userRole: user.role,
            // D5: dollar figures only for roles that can open the fee pages they link to
            canSeeMoney: hasPermission(session, Permissions.FINANCE_INVOICE_VIEW_ALL),
            centerName: user.centerName,
            // Decimal isn't serialisable across the server/client boundary
            finance: {
              outstanding: outstanding._sum.balance?.toNumber() ?? 0,
              outstandingInvoices: outstanding._count,
              paidThisMonth: paidThisMonth._sum.amount?.toNumber() ?? 0,
              pendingRefunds,
            },
            studentsCount,
            tutorsCount: tutors.length,
            unplacedStudents: unplaced.map((s) => ({ id: s.id, name: s.name ?? "Student", email: s.email })),
            attendanceTrends,
            overallAttendanceRate,
            tutorStats: tutors.map((t) => ({
              id: t.id,
              name: t.name ?? "Tutor",
              sessionsThisMonth: t.tutorSessions.length,
              studentSeatsThisMonth: t.tutorSessions.reduce((sum, s) => sum + s._count.studentEnrollments, 0),
            })),
            recentPayments: recentPayments.map((p) => ({
              id: p.id,
              amount: p.amount.toNumber(),
              method: p.method,
              date: p.paymentDate.toISOString(),
              invoiceNumber: p.invoice.invoiceNumber,
              studentName: nameOf.get(p.invoice.studentId) ?? "Student",
            })),
          }}
        />
      </main>
    </div>
  );
}

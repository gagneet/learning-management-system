// @featuretrace:tutoring-paper — Printable worksheet labels (QR + text tag) per student written item, and upload-by-tag.
// Layer: frontend
// Data flow: auth() → canRunConsole → enrolments + WRITTEN plan items → paperTag → QR SVG; PaperUpload(tag) → POST paper-work (centre-scoped)
// Related: lib/tutoring/paper.ts
//          components/tutoring/PaperUpload.tsx
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import PaperUpload from "@/components/tutoring/PaperUpload";
import { canRunConsole } from "@/lib/tutoring/console";
import { paperTag } from "@/lib/tutoring/paper";

export default async function PaperLabelsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  const { id } = await params;

  const s = await prisma.session.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      startTime: true,
      tutorId: true,
      centreId: true,
      studentEnrollments: {
        select: {
          student: { select: { id: true, name: true } },
          planItems: { where: { kind: "WRITTEN" }, select: { id: true, title: true, exerciseId: true }, orderBy: { order: "asc" } },
        },
        orderBy: { student: { name: "asc" } },
      },
    },
  });
  if (!s || !canRunConsole(user, s)) notFound();

  // One label per written item; a student without one still gets a general label.
  const labels = await Promise.all(
    s.studentEnrollments.flatMap((e) =>
      (e.planItems.length ? e.planItems : [{ id: `${e.student.id}-general`, title: "Written work", exerciseId: null }]).map(async (item) => {
        const tag = paperTag({ studentId: e.student.id, exerciseId: item.exerciseId, sessionId: s.id });
        return { key: item.id, student: e.student.name ?? "Student", title: item.title, tag, qr: await QRCode.toString(tag, { type: "svg", margin: 1, width: 96 }) };
      }),
    ),
  );

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-900 print:bg-white">
      <div className="print:hidden">
        <Header
          user={{ name: user.name ?? "", email: user.email ?? "", role: user.role }}
          title="Paper labels"
          breadcrumbs={[
            { label: "Sessions", href: "/dashboard/tutor/sessions" },
            { label: s.title, href: `/dashboard/tutor/sessions/${s.id}` },
            { label: "Paper labels" },
          ]}
        />
      </div>
      <main id="main-content" className="container mx-auto flex-1 space-y-6 px-4 py-6">
        <section className="rounded-2xl bg-white p-4 shadow print:hidden dark:bg-gray-800">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Paper labels — {s.title}</h1>
          <p className="mt-1 text-gray-700 dark:text-gray-200">
            Print and stick one on each worksheet. When you photograph a sheet away from the console, scan its code below so
            the photo goes to the right student.
          </p>
          <div className="mt-4 max-w-md">
            <PaperUpload label="Photo of the sheet" />
          </div>
        </section>

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-2">
          {labels.map((l) => (
            <li key={l.key} data-testid="paper-label" className="flex items-center gap-3 rounded-lg border border-gray-300 bg-white p-3 text-gray-900 break-inside-avoid">
              <span aria-hidden="true" className="shrink-0" dangerouslySetInnerHTML={{ __html: l.qr }} />
              <span className="min-w-0">
                <span className="block font-semibold">{l.student}</span>
                <span className="block text-sm">{l.title}</span>
                <span className="block break-all font-mono text-xs">{l.tag}</span>
              </span>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

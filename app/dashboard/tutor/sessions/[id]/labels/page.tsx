// @featuretrace:tutoring-paper — Printable worksheet labels (template H: a print sheet of QR + text tags, one per student
//                                 written item), and upload-by-tag.
// Layer: frontend
// Data flow: auth() → canRunConsole → enrolments + WRITTEN plan items → paperTag → QR SVG; PaperUpload(tag) → POST paper-work (centre-scoped)
// Related: lib/tutoring/paper.ts
//          components/tutoring/PaperUpload.tsx
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PaperUpload from "@/components/tutoring/PaperUpload";
import { canRunConsole } from "@/lib/tutoring/console";
import { paperTag } from "@/lib/tutoring/paper";
import PageCrumb from "@/components/navigation/PageCrumb";
import { DocPage } from "@/components/templates";
import { PrintButton } from "@/components/ui/PrintButton";
import { centreTimezone } from "@/lib/academic/route-helpers";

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

  const timeZone = await centreTimezone(s.centreId);
  const when = s.startTime.toLocaleString("en-AU", { timeZone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const students = new Set(labels.map((l) => l.student)).size;

  return (
    <>
      <PageCrumb href={`/dashboard/tutor/sessions/${s.id}`} label={s.title} />
      <DocPage
        eyebrow="Paper labels"
        title={s.title}
        meta={`${when} · ${labels.length} label${labels.length === 1 ? "" : "s"} for ${students} student${students === 1 ? "" : "s"}`}
        actions={<PrintButton label="Print labels" />}
      >
        <section aria-labelledby="scan" className="flex flex-col gap-3 rounded-xl bg-paper px-5 py-4 print:hidden dark:bg-gray-900">
          <h2 id="scan" className="!mt-0">Photograph a sheet</h2>
          <p className="text-sm text-ink-2 dark:text-gray-300">
            Print and stick one label on each worksheet. When you photograph a sheet away from the console, scan its code here so
            the photo goes to the right student.
          </p>
          <div className="max-w-md">
            <PaperUpload label="Photo of the sheet" />
          </div>
        </section>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-2">
          {labels.map((l) => (
            <li
              key={l.key}
              data-testid="paper-label"
              className="flex break-inside-avoid items-center gap-3 rounded-xl border border-dashed border-line-hover bg-white p-3 text-ink print:rounded-none print:border-solid print:border-black"
            >
              <span aria-hidden="true" className="shrink-0" dangerouslySetInnerHTML={{ __html: l.qr }} />
              <span className="min-w-0 leading-snug">
                <span className="block text-sm font-semibold">{l.student}</span>
                <span className="block text-xs">{l.title}</span>
                <span className="mt-0.5 block break-all font-mono text-[11px]">{l.tag}</span>
              </span>
            </li>
          ))}
        </ul>
      </DocPage>
    </>
  );
}

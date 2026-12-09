// @featuretrace:assessor-turnaround — My turnaround (template G): median hand-in → release hours and 48 h SLA breaches, mine and the centre's.
// Layer: router
// Data flow: auth() → MARKING_QUEUE_VIEW → loadReleasedMarks + loadQueue (viewer's items, the same count as the queue page) (centre-scoped) → turnaroundSummary → AnalyticsPage
// Related: lib/marking/turnaround.ts, lib/marking/load.ts, components/charts/LineChart.tsx, components/charts/BarChart.tsx
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { loadQueue, loadReleasedMarks } from "@/lib/marking/load";
import { isPastSla, SLA_HOURS } from "@/lib/marking/queue";
import { TURNAROUND_WINDOW_DAYS, turnaroundSummary } from "@/lib/marking/turnaround";
import { AnalyticsPage, type Kpi } from "@/components/templates";
import { LineChart } from "@/components/charts/LineChart";
import { BarChart } from "@/components/charts/BarChart";

const hours = (h: number | null) => (h === null ? "–" : h < 48 ? `${Math.round(h)} h` : `${(h / 24).toFixed(1)} d`);

export default async function TurnaroundPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.MARKING_QUEUE_VIEW)) redirect("/dashboard");

  const now = new Date();
  const [marks, queue] = await Promise.all([loadReleasedMarks(session.user.centerId, now), loadQueue(session.user.centerId, session.user.role)]);
  const s = turnaroundSummary(marks, session.user.id, now);
  const waitingLate = queue.filter((i) => isPastSla(i.submittedAt, now)).length;

  const kpis: Kpi[] = [
    { label: "My median turnaround", value: hours(s.mine.medianHours), delta: `${s.mine.released} released by me, last ${TURNAROUND_WINDOW_DAYS} days`, trend: "none" },
    { label: "My SLA breaches", value: s.mine.breaches, delta: `Released after ${SLA_HOURS} h`, trend: s.mine.breaches > 0 ? "bad" : "none" },
    { label: "Centre median", value: hours(s.medianHours), delta: `${s.released} released, last ${TURNAROUND_WINDOW_DAYS} days`, trend: "none" },
    { label: "Centre SLA breaches", value: s.breaches, delta: `Released after ${SLA_HOURS} h`, trend: s.breaches > 0 ? "bad" : "none" },
    { label: "Waiting past SLA now", value: waitingLate, delta: `${queue.length} in the queue`, trend: waitingLate > 0 ? "bad" : "none" },
  ];

  return (
    <AnalyticsPage
      eyebrow="Marking"
      title="My turnaround"
      description={`How long work waits between hand-in and a released mark. The target is ${SLA_HOURS} hours.`}
      kpis={kpis}
      charts={
        <>
          <LineChart
            title="Median turnaround by week"
            note={`Centre, hours from hand-in to release. Target ${SLA_HOURS} h.`}
            xLabels={s.weeks.map((w) => w.label)}
            series={[
              { label: "Median hours", color: "#A23B7A", values: s.weeks.map((w) => (w.medianHours === null ? null : Math.round(w.medianHours))) },
              { label: `${SLA_HOURS} h target`, color: "#9AA0A8", dashed: true, values: s.weeks.map(() => SLA_HOURS) },
            ]}
            min={0}
            format={(v) => `${v} h`}
          />
          <BarChart
            title="SLA breaches by week"
            note={`Centre marks released after ${SLA_HOURS} hours`}
            data={s.weeks.map((w) => ({ label: w.label, value: w.breaches }))}
            color="#E3A26B"
            valueLabel="Breaches"
          />
        </>
      }
    />
  );
}

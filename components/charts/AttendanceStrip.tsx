// @featuretrace:charts — Mini attendance bars (8 weeks): attended full height green, missed 30 % red, school-holiday weeks
// (R2-4) a short grey bar; the words say the count, so holidays never read as low attendance.
// Layer: frontend
// Related: components/charts/scale.ts, lib/supervisor-analytics.ts (attendanceWeeks)

const STYLE = {
  attended: { height: "100%", background: "#8CC3A2" },
  missed: { height: "30%", background: "#C2362B" },
  holiday: { height: "15%", background: "#B8B4AA" },
} as const;

export function AttendanceStrip({ weeks }: { weeks: (boolean | "holiday")[] }) {
  const kinds = weeks.map((w) => (w === "holiday" ? "holiday" : w ? "attended" : "missed"));
  const n = kinds.filter((k) => k === "attended").length;
  const holidays = kinds.filter((k) => k === "holiday").length;
  const school = weeks.length - holidays;
  const label = `Attended ${n} of ${school} weeks${holidays ? `, ${holidays} school holiday week${holidays === 1 ? "" : "s"}` : ""}`;
  return (
    <span className="inline-flex h-5 items-end gap-[3px]" role="img" aria-label={label}>
      {kinds.map((k, i) => (
        <span key={i} data-week={k} title={k === "holiday" ? "School holidays" : undefined} className="w-1.5 rounded-sm" style={STYLE[k]} />
      ))}
    </span>
  );
}

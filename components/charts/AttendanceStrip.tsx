// @featuretrace:charts — Mini attendance bars (8 weeks): attended full height green, missed 30 % red; the words say the count.
// Layer: frontend
// Related: components/charts/scale.ts

export function AttendanceStrip({ weeks }: { weeks: boolean[] }) {
  const n = weeks.filter(Boolean).length;
  return (
    <span className="inline-flex h-5 items-end gap-[3px]" role="img" aria-label={`Attended ${n} of ${weeks.length} weeks`}>
      {weeks.map((ok, i) => (
        <span key={i} data-week={ok ? "attended" : "missed"} className="w-1.5 rounded-sm" style={{ height: ok ? "100%" : "30%", background: ok ? "#8CC3A2" : "#C2362B" }} />
      ))}
    </span>
  );
}

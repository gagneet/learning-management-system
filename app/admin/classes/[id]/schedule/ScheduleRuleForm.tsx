"use client";
// @featuretrace:p7-admin — Add a weekly schedule rule (days, time, length, dates); the API generates the class's sessions.
// Layer: frontend
// @featuretrace:booking-conflicts — Shows a schedule's 409 (the clashing sessions); a student clash offers "Schedule them anyway".
// Data flow: fields → POST /api/academic/classes/[id]/schedule → router.refresh() (calendar + rules re-render), or the 409
//            message; the tick resends with allowOverlap (centre-scoped)
// Related: app/admin/classes/[id]/schedule/page.tsx, app/api/academic/classes/[id]/schedule/route.ts
import { useState } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass, primaryButton } from "@/components/templates";

interface ScheduleRuleFormProps {
  classId: string;
}

export function ScheduleRuleForm({ classId }: ScheduleRuleFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // WF-10b: set when the server warned about a student clash; the tick sends allowOverlap.
  const [canOverride, setCanOverride] = useState(false);
  const [allowOverlap, setAllowOverlap] = useState(false);

  const [formData, setFormData] = useState({
    recurrence: "WEEKLY",
    startDate: "",
    endDate: "",
    daysOfWeek: [] as number[],
    startTime: "16:30",
    durationMin: 60,
  });

  const days = [
    { label: "Sun", value: 0 },
    { label: "Mon", value: 1 },
    { label: "Tue", value: 2 },
    { label: "Wed", value: 3 },
    { label: "Thu", value: 4 },
    { label: "Fri", value: 5 },
    { label: "Sat", value: 6 },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.daysOfWeek.length === 0) {
      setError("Please select at least one day of the week");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/academic/classes/${classId}/schedule`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...formData, allowOverlap: canOverride && allowOverlap }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string; canOverride?: boolean };
        setCanOverride(data.canOverride === true);
        setAllowOverlap(false);
        throw new Error(data.error || "Failed to add schedule rule");
      }
      setCanOverride(false);
      setAllowOverlap(false);

      router.refresh();
      setFormData({
        ...formData,
        startDate: "",
        endDate: "",
        daysOfWeek: [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add schedule rule");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDayToggle = (dayValue: number) => {
    setFormData((prev) => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(dayValue)
        ? prev.daysOfWeek.filter((d) => d !== dayValue)
        : [...prev.daysOfWeek, dayValue],
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="rounded-[10px] border border-[#F4C7C2] bg-[#FDECEA] px-3 py-2 text-sm text-[#9B2A20] dark:border-red-800 dark:bg-red-950/40 dark:text-red-100">
          {error}
        </p>
      )}

      <fieldset>
        <legend className={labelClass}>Days of the week</legend>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {days.map((day) => {
            const on = formData.daysOfWeek.includes(day.value);
            return (
              <button
                key={day.value}
                type="button"
                aria-pressed={on}
                onClick={() => handleDayToggle(day.value)}
                className={`h-9 min-w-11 rounded-full px-3 text-xs font-medium [@media(pointer:coarse)]:h-11 ${
                  on ? "bg-ink text-white dark:bg-white dark:text-ink" : "border border-line text-ink hover:border-line-hover dark:border-gray-600 dark:text-gray-200"
                }`}
              >
                {day.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <label className={labelClass}>
          Start time
          <input type="time" required value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} className={`${inputClass} mt-1`} />
        </label>
        <label className={labelClass}>
          Length (min)
          <input type="number" required min="15" step="15" value={formData.durationMin} onChange={(e) => setFormData({ ...formData, durationMin: parseInt(e.target.value) })} className={`${inputClass} mt-1`} />
        </label>
      </div>

      <label className={labelClass}>
        Start date
        <input type="date" required value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} className={`${inputClass} mt-1`} />
      </label>

      <label className={labelClass}>
        End date (optional)
        <input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} className={`${inputClass} mt-1`} />
      </label>

      {canOverride && (
        <label className="flex items-start gap-2 text-sm text-ink dark:text-gray-200">
          <input type="checkbox" checked={allowOverlap} onChange={(e) => setAllowOverlap(e.target.checked)} className="mt-0.5 h-4 w-4" />
          Schedule them anyway: these students will be in two sessions at once.
        </label>
      )}

      <button type="submit" disabled={isLoading} className={primaryButton}>
        {isLoading ? "Saving…" : "Add rule & generate sessions"}
      </button>
    </form>
  );
}

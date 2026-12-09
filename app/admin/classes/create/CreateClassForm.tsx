"use client";
// @featuretrace:p7-admin — New class form: class, tutor, dates, group size (GroupSizeWarning inline above 6), From Year / To Year (R2-12); Create / Cancel.
// Layer: frontend
// Data flow: fields → POST /api/academic/classes (centre from the session) → /admin/classes
// Related: app/admin/classes/create/page.tsx, components/tutoring/GroupSizeWarning.tsx, lib/tutoring/capacity.ts
import { useState } from "react";
import { useRouter } from "next/navigation";
import GroupSizeWarning from "@/components/tutoring/GroupSizeWarning";
import { GROUP_SIZE_CEILING } from "@/lib/tutoring/capacity";
import { FormSection, SaveBar, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates";
import { SaveStatus } from "@/components/templates/SaveStatus";
import { SCHOOL_YEARS } from "@/lib/admin/class-years";

interface Teacher {
  id: string;
  name: string;
}

interface CreateClassFormProps {
  teachers: Teacher[];
}

export function CreateClassForm({ teachers }: CreateClassFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    subject: "",
    teacherId: "",
    startDate: "",
    endDate: "",
    maxCapacity: 5,
    gradeMin: "",
    gradeMax: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/academic/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          maxCapacity: parseInt(formData.maxCapacity.toString()),
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Failed to create class");
      }

      router.push("/admin/classes");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create class");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FormSection title="Class">
        <label className={labelClass}>
          Class name (required)
          <input type="text" name="name" required value={formData.name} onChange={handleChange} placeholder="e.g. Maths Year 5 – Term 1" className={`${inputClass} mt-1`} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Subject (required)
            <input type="text" name="subject" required value={formData.subject} onChange={handleChange} placeholder="e.g. Maths" className={`${inputClass} mt-1`} />
          </label>
          <label className={labelClass}>
            Tutor (required)
            <select name="teacherId" required value={formData.teacherId} onChange={handleChange} className={`${inputClass} mt-1`}>
              <option value="">Select a tutor</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </FormSection>

      <FormSection title="Dates">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Start date (required)
            <input type="date" name="startDate" required value={formData.startDate} onChange={handleChange} className={`${inputClass} mt-1`} />
          </label>
          <label className={labelClass}>
            End date (optional)
            <input type="date" name="endDate" value={formData.endDate} onChange={handleChange} className={`${inputClass} mt-1`} />
          </label>
        </div>
      </FormSection>

      <FormSection title="Group" description="Group size and the year levels this class is for">
        <div>
          <label htmlFor="maxCapacity" className={labelClass}>
            Group size (max {GROUP_SIZE_CEILING})
          </label>
          <input id="maxCapacity" type="number" name="maxCapacity" min="1" max={GROUP_SIZE_CEILING} value={formData.maxCapacity} onChange={handleChange} className={`${inputClass} mt-1 sm:max-w-[200px]`} />
          <GroupSizeWarning size={Number(formData.maxCapacity)} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:max-w-[420px]">
          {(["gradeMin", "gradeMax"] as const).map((name) => (
            <label key={name} className={labelClass}>
              {name === "gradeMin" ? "From Year" : "To Year"}
              <select name={name} value={formData[name]} onChange={handleChange} className={`${inputClass} mt-1`}>
                <option value="">Any</option>
                {SCHOOL_YEARS.map((y) => (
                  <option key={y.value} value={y.value}>
                    {y.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </FormSection>

      <SaveBar status={<SaveStatus state={error ? { kind: "error", message: error } : { kind: "idle" }} />}>
        <button type="submit" disabled={isLoading} className={primaryButton}>
          {isLoading ? "Creating…" : "Create class"}
        </button>
        <button type="button" onClick={() => router.back()} className={secondaryButton}>
          Cancel
        </button>
      </SaveBar>
    </form>
  );
}

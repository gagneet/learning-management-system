"use client";
// @featuretrace:admin-screens — R2-12: edit a class: name, subject, tutor, dates and From Year / To Year (validated on the server).
// Layer: frontend
// Data flow: fields → PATCH /api/academic/classes/[id] (centre from the session) → refresh (centre-scoped)
// Related: app/admin/classes/[id]/edit/page.tsx, lib/admin/class-years.ts, app/api/academic/classes/[id]/route.ts

import type { ClassCohort } from "@prisma/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SCHOOL_YEARS } from "@/lib/admin/class-years";

interface Teacher {
  id: string;
  name: string;
}

interface EditClassFormProps {
  classData: Pick<ClassCohort, "id" | "name" | "subject" | "teacherId" | "startDate" | "endDate" | "maxCapacity" | "gradeMin" | "gradeMax">;
  teachers: Teacher[];
}

export function EditClassForm({ classData, teachers }: EditClassFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: classData.name,
    subject: classData.subject,
    teacherId: classData.teacherId,
    startDate: classData.startDate ? new Date(classData.startDate).toISOString().split('T')[0] : "",
    endDate: classData.endDate ? new Date(classData.endDate).toISOString().split('T')[0] : "",
    maxCapacity: classData.maxCapacity,
    // 0 is Foundation, so ?? (not ||)
    gradeMin: classData.gradeMin === null ? "" : String(classData.gradeMin),
    gradeMax: classData.gradeMax === null ? "" : String(classData.gradeMax),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/academic/classes/${classData.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          maxCapacity: parseInt(formData.maxCapacity.toString()),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update class");
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update class");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div role="alert" className="text-red-600 text-sm dark:text-red-300">{error}</div>}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Subject</label>
        <input
          type="text"
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tutor</label>
        <select
          value={formData.teacherId}
          onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
        >
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Start Date</label>
          <input
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">End Date</label>
          <input
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {(["gradeMin", "gradeMax"] as const).map((name) => (
          <label key={name} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            {name === "gradeMin" ? "From Year" : "To Year"}
            <select
              value={formData[name]}
              onChange={(e) => setFormData({ ...formData, [name]: e.target.value })}
              className="mt-1 w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
            >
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
      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
        {isLoading ? "Saving..." : "Update Class"}
      </button>
    </form>
  );
}

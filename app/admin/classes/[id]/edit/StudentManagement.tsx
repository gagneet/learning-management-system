"use client";
// @featuretrace:admin-screens — R2-12: the students in a class: add from the centre's students, remove with an in-place ConfirmButton.
// Layer: frontend
// Data flow: page (members + centre students) → POST/DELETE /api/academic/classes/[id]/members → refresh (centre-scoped)
// Related: app/admin/classes/[id]/edit/page.tsx
import type { Prisma } from "@prisma/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

interface Student {
  id: string;
  name: string;
  email: string;
}

type Member = Prisma.ClassMembershipGetPayload<{ include: { student: { select: { id: true; name: true; email: true } } } }>;

interface StudentManagementProps {
  classId: string;
  currentMembers: Member[];
  allStudents: Student[];
}

export function StudentManagement({ classId, currentMembers, allStudents }: StudentManagementProps) {
  const router = useRouter();
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const availableStudents = allStudents.filter(
    (s) => !currentMembers.some((m) => m.studentId === s.id)
  );

  const handleAddStudent = async () => {
    if (!selectedStudentId) return;
    setIsLoading(true);

    try {
      const response = await fetch(`/api/academic/classes/${classId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: selectedStudentId }),
      });

      if (response.ok) {
        setSelectedStudentId("");
        router.refresh();
      }
    } catch (error) {
      console.error("Error adding student:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    setIsLoading(true);

    try {
      const response = await fetch(`/api/academic/classes/${classId}/members?studentId=${studentId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        router.refresh();
      }
    } catch (error) {
      console.error("Error removing student:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <select
          value={selectedStudentId}
          onChange={(e) => setSelectedStudentId(e.target.value)}
          className="flex-1 px-3 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
        >
          <option value="">Add student to class...</option>
          {availableStudents.map((s) => (
            <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
          ))}
        </select>
        <button
          onClick={handleAddStudent}
          disabled={!selectedStudentId || isLoading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          Add
        </button>
      </div>

      <div className="overflow-hidden border border-gray-200 dark:border-gray-700 rounded-lg">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {currentMembers.map((member) => (
              <tr key={member.id}>
                <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-300">
                  {member.student.name}
                </td>
                <td className="px-4 py-2 text-right">
                  <ConfirmButton
                    question={`Remove ${member.student.name} from this class?`}
                    confirmLabel="Yes, remove"
                    onConfirm={() => void handleRemoveStudent(member.studentId)}
                    disabled={isLoading}
                    className="text-red-600 hover:text-red-900 text-sm"
                  >
                    Remove
                  </ConfirmButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {currentMembers.length === 0 && (
          <p className="p-4 text-center text-sm text-ink-2 dark:text-gray-300">No students in this class yet. Add one from the list above.</p>
        )}
      </div>
    </div>
  );
}

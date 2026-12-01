"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  homeworkId: string;
  maxScore: number;
  initialScore: number | null;
  initialFeedback: string;
  alreadyGraded: boolean;
}

export default function HomeworkGradeForm({ homeworkId, maxScore, initialScore, initialFeedback, alreadyGraded }: Props) {
  const router = useRouter();
  const [score, setScore] = useState(initialScore?.toString() ?? "");
  const [feedback, setFeedback] = useState(initialFeedback);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalScore = Number(score);
    if (score === "" || !Number.isFinite(totalScore) || totalScore < 0 || totalScore > maxScore) {
      setError(`Score must be between 0 and ${maxScore}`);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/homework/${homeworkId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "GRADED", totalScore, feedback }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to save grade");
        return;
      }
      router.push("/dashboard/tutor/marking");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{alreadyGraded ? "Update Grade" : "Grade"}</h2>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <label className="block">
        <span className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Score (out of {maxScore})</span>
        <input
          type="number"
          min={0}
          max={maxScore}
          step="0.5"
          required
          value={score}
          onChange={(e) => setScore(e.target.value)}
          className="w-40 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        />
      </label>
      <label className="block">
        <span className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Feedback</span>
        <textarea
          rows={4}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        />
      </label>
      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-medium"
      >
        {saving ? "Saving..." : "Save Grade"}
      </button>
    </form>
  );
}

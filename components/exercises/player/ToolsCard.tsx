"use client";
// @featuretrace:exercise-item-check — Tools side panel: a scratch pad (kept for this visit only) and optional fraction strips.
// Layer: frontend
// Data flow: ExercisePlayer / LessonDetailClient → ToolsCard (local state only, nothing is saved)
// Related: components/exercises/player/parts.tsx
import { useState } from "react";
import { PencilLine, Ruler } from "lucide-react";
import { FractionStrips, PanelCard } from "./parts";

const toolButton =
  "flex h-12 w-full items-center gap-2.5 rounded-xl border px-3.5 text-[15px] text-ink dark:text-white aria-expanded:border-[#0E7C86] aria-expanded:bg-[#F0F9F8] dark:aria-expanded:bg-teal-900/30 border-[#E2E8E6] bg-white hover:border-[#D9D4CA] dark:border-gray-600 dark:bg-gray-800";

export function ToolsCard({ fractionStrips = false }: { fractionStrips?: boolean }) {
  const [pad, setPad] = useState(false);
  const [strips, setStrips] = useState(false);
  const [notes, setNotes] = useState("");
  return (
    <PanelCard title="Tools" className="gap-3">
      <button type="button" aria-expanded={pad} aria-controls="scratch-pad" onClick={() => setPad(!pad)} className={toolButton}>
        <PencilLine aria-hidden className="h-[18px] w-[18px]" />
        Scratch pad
      </button>
      {pad && (
        <div id="scratch-pad">
          <label htmlFor="scratch-pad-notes" className="sr-only">
            Scratch pad (not saved or marked)
          </label>
          <textarea
            id="scratch-pad-notes"
            rows={6}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Work it out here. This isn't marked."
            className="w-full rounded-xl border border-[#E2E8E6] bg-white px-3 py-2 font-read text-base text-ink placeholder:text-ink-3 focus:border-[#0E7C86] dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-400"
          />
        </div>
      )}
      {fractionStrips && (
        <>
          <button type="button" aria-expanded={strips} aria-controls="fraction-strips" onClick={() => setStrips(!strips)} className={toolButton}>
            <Ruler aria-hidden className="h-[18px] w-[18px]" />
            Fraction strips
          </button>
          {strips && (
            <div id="fraction-strips">
              <FractionStrips />
            </div>
          )}
        </>
      )}
    </PanelCard>
  );
}

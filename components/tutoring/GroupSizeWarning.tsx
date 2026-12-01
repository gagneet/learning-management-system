// @featuretrace:tutoring-capacity — Inline warning shown wherever an admin sets a group size above 6.
// Layer: frontend
// Data flow: group-size inputs → GroupSizeWarning (no I/O) (global)
// Related: lib/tutoring/capacity.ts
//          components/tutoring/TutoringSettingsForm.tsx
//          app/admin/settings/page.tsx
import { EFFECTIVE_GROUP_SIZE, GROUP_SIZE_WARNING_TEXT, groupSizeWarnings } from "@/lib/tutoring/capacity";

export default function GroupSizeWarning({ size }: { size: number }) {
  const warnings = groupSizeWarnings(size);
  if (warnings.length === 0) return null;
  return (
    <p
      role="status"
      data-testid="group-size-warning"
      className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
    >
      <span aria-hidden="true">⚠️ </span>
      <strong>Above {EFFECTIVE_GROUP_SIZE} students.</strong> {GROUP_SIZE_WARNING_TEXT[warnings[0]]}
    </p>
  );
}

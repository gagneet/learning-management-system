// @featuretrace:tutoring-capacity — Inline warning shown wherever an admin sets a group size above 6.
// Layer: frontend
// Data flow: group-size inputs → GroupSizeWarning (no I/O) (global)
// Related: lib/tutoring/capacity.ts
//          components/ui/Banner.tsx
//          components/tutoring/TutoringSettingsForm.tsx
//          app/admin/settings/page.tsx
import { EFFECTIVE_GROUP_SIZE, GROUP_SIZE_WARNING_TEXT, groupSizeWarnings } from "@/lib/tutoring/capacity";
import { Banner } from "@/components/ui/Banner";

export default function GroupSizeWarning({ size }: { size: number }) {
  const warnings = groupSizeWarnings(size);
  if (warnings.length === 0) return null;
  return (
    <Banner tone="warning" testId="group-size-warning" title={`Above ${EFFECTIVE_GROUP_SIZE} students.`} className="mt-2">
      {GROUP_SIZE_WARNING_TEXT[warnings[0]]}
    </Banner>
  );
}

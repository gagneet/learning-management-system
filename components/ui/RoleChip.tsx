// @featuretrace:p7-admin — Role chip: the role in words ("Tutor", "Assessor") on its role tint pill (lib/design/tokens.ts ROLE_TINTS).
// Layer: frontend
// Related: lib/navigation.ts (roleLabel), components/ui/Chip.tsx, app/admin/users/page.tsx
// Tests: tests/api/p7-admin-pages.test.ts
import { ROLE_TINTS } from "@/lib/design/tokens";
import { roleLabel } from "@/lib/navigation";
import { Chip } from "./Chip";

export function RoleChip({ role, className = "" }: { role: string; className?: string }) {
  const t = ROLE_TINTS[role];
  return (
    <Chip bg={t?.pill} ink={t?.ink} className={className}>
      {roleLabel(role)}
    </Chip>
  );
}

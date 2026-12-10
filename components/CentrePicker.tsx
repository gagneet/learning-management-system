// @featuretrace:super-admin-scope — OPS-12: the super admin's centre picker on Centre Settings and Today in the centre
// (home centre first). A GET form: the choice lives in the URL as ?centreId=.
// Layer: frontend
// Data flow: centreOptions (global, super admin only) → <select name="centreId"> → page reloads with ?centreId= → pickedCentre
// Related: lib/centre-scope.ts, app/admin/settings/page.tsx, app/dashboard/supervisor/today/page.tsx
import type { CentreOption } from "@/lib/centre-scope";
import { inputClass, secondaryButton } from "@/components/templates";

export default function CentrePicker({ centres, value, homeId }: { centres: CentreOption[]; value: string | undefined; homeId: string }) {
  if (centres.length < 2) return null;
  return (
    <form method="get" className="flex flex-wrap items-end gap-2" aria-label="Pick a centre">
      <label htmlFor="centre-picker" className="block text-[13px] font-medium text-ink-2 dark:text-gray-200">
        Centre
        <select id="centre-picker" name="centreId" defaultValue={value} className={`${inputClass} mt-1 block w-auto`}>
          {centres.map((c) => (
            <option key={c.id} value={c.id}>{c.id === homeId ? `${c.name} (home centre)` : c.name}</option>
          ))}
        </select>
      </label>
      <button type="submit" className={secondaryButton}>Show</button>
    </form>
  );
}

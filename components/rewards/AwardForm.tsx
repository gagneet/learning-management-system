"use client";
// @featuretrace:awards-catalogue — AUD-ui-3: add or edit a prize; archive, put back or delete one.
// Layer: frontend
// Data flow: Prize catalogue → POST /api/v1/awards | PATCH, DELETE /api/v1/awards/[id] → router.refresh (centre-scoped)
// Related: app/dashboard/supervisor/rewards/catalogue/page.tsx, lib/rewards/catalogue.ts
// Tests: tests/api/awards-catalogue.test.ts
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AwardType } from "@prisma/client";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { FormMessage } from "@/components/ui/Banner";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates";
import { AWARD_TYPE_LABEL, COST_MAX, DESCRIPTION_MAX, NAME_MAX } from "@/lib/rewards/catalogue";

export interface AwardFormValues {
  id: string;
  name: string;
  description: string | null;
  awardType: AwardType;
  xpCost: number;
  stockQuantity: number | null;
  imageUrl: string | null;
}

const SMALL = "inline-flex min-h-9 items-center rounded-[10px] px-3 text-[13px] font-semibold disabled:opacity-50 [@media(pointer:coarse)]:min-h-11";
const QUIET = `${SMALL} border border-line-hover bg-white text-ink hover:bg-subtle dark:border-gray-600 dark:bg-gray-900 dark:text-white`;

/** One request; returns the error to show, or null. */
async function send(url: string, method: string, body?: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, ...(body !== undefined && { body: JSON.stringify(body) }) });
    if (res.ok) return null;
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    return json.error ?? "That didn't work. Try again.";
  } catch {
    return "No connection. Check the network and try again.";
  }
}

/** Add a prize (no `award`) or edit one; `doneHref` closes the edit. */
export function AwardForm({ award, doneHref }: { award?: AwardFormValues; doneHref: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const id = award?.id ?? "new";

  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const stock = text("stockQuantity");
    const body = {
      name: text("name"),
      xpCost: Number(text("xpCost")),
      awardType: text("awardType"),
      stockQuantity: stock === "" ? null : Number(stock),
      description: text("description"),
      imageUrl: text("imageUrl"),
    };
    setBusy(true);
    setError(null);
    setSaved(null);
    const err = await send(award ? `/api/v1/awards/${award.id}` : "/api/v1/awards", award ? "PATCH" : "POST", body);
    setBusy(false);
    if (err) return setError(err);
    if (award) router.push(doneHref);
    else {
      form.reset();
      setSaved(`Added “${body.name}”.`);
    }
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" aria-label={award ? `Edit ${award.name}` : "Add a prize"}>
      <div>
        <label htmlFor={`${id}-name`} className={labelClass}>Name</label>
        <input id={`${id}-name`} name="name" required maxLength={NAME_MAX} defaultValue={award?.name} className={inputClass} />
      </div>
      <div>
        <label htmlFor={`${id}-type`} className={labelClass}>Kind</label>
        <select id={`${id}-type`} name="awardType" defaultValue={award?.awardType ?? "GIFT"} className={inputClass}>
          {Object.entries(AWARD_TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-cost`} className={labelClass}>Mastery points</label>
        <input id={`${id}-cost`} name="xpCost" type="number" required min={1} max={COST_MAX} step={1} defaultValue={award?.xpCost} className={inputClass} />
      </div>
      <div>
        <label htmlFor={`${id}-stock`} className={labelClass}>In stock</label>
        <input id={`${id}-stock`} name="stockQuantity" type="number" min={0} step={1} defaultValue={award?.stockQuantity ?? ""} aria-describedby={`${id}-stock-hint`} className={inputClass} />
        <p id={`${id}-stock-hint`} className="mt-1 text-xs text-ink-2 dark:text-gray-300">Leave empty for unlimited. Each prize chosen takes one.</p>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${id}-desc`} className={labelClass}>Description (optional)</label>
        <textarea id={`${id}-desc`} name="description" rows={2} maxLength={DESCRIPTION_MAX} defaultValue={award?.description ?? ""} className={inputClass} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${id}-img`} className={labelClass}>Picture link (optional, https://)</label>
        <input id={`${id}-img`} name="imageUrl" type="url" pattern="https://.*" defaultValue={award?.imageUrl ?? ""} className={inputClass} />
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className={primaryButton}>{award ? "Save changes" : "Add prize"}</button>
        {award && <Link href={doneHref} className={secondaryButton}>Cancel</Link>}
        <FormMessage>{error}</FormMessage>
        <FormMessage tone="done">{saved}</FormMessage>
      </div>
    </form>
  );
}

/** Archive (off the shelf, history kept) or put back; delete only a prize nobody has chosen. */
export function AwardActions({ id, name, isActive, chosen, editHref }: { id: string; name: string; isActive: boolean; chosen: number; editHref: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(method: "PATCH" | "DELETE", body?: unknown): Promise<void> {
    setBusy(true);
    setError(null);
    const err = await send(`/api/v1/awards/${id}`, method, body);
    setBusy(false);
    if (err) setError(err);
    else router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isActive ? (
        <>
          <Link href={editHref} className={QUIET} aria-label={`Edit ${name}`}>Edit</Link>
          <ConfirmButton
            question={`Take “${name}” off the shelf? Students can't choose it; prizes already chosen can still be handed out.`}
            confirmLabel="Yes, archive"
            onConfirm={() => run("PATCH", { isActive: false })}
            disabled={busy}
            className={QUIET}
          >
            Archive
          </ConfirmButton>
        </>
      ) : (
        <button type="button" disabled={busy} onClick={() => run("PATCH", { isActive: true })} className={QUIET}>
          Put back on the shelf
        </button>
      )}
      {chosen === 0 && (
        <ConfirmButton question={`Delete “${name}”? This can't be undone.`} confirmLabel="Yes, delete" onConfirm={() => run("DELETE")} disabled={busy} className={QUIET}>
          Delete
        </ConfirmButton>
      )}
      <FormMessage>{error}</FormMessage>
    </div>
  );
}

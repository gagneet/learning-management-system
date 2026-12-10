"use client";
// @featuretrace:child-switcher — Header pill: pick which child every parent page shows; stays on the same page.
// Layer: frontend
// Data flow: click → cookie al_child → router.refresh() → parent pages read selectedChild()
// Related: lib/parent-child.ts
//          components/shell/ParentNav.tsx
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { rememberChild, type ChildRef } from "@/lib/parent-child";
import { initials } from "./AccountMenu";

const firstName = (name: string) => name.split(" ")[0] || name;

function Dot({ name }: { name: string }) {
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-role-student text-[11px] font-semibold text-white" aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export default function ChildSwitcher({ kids, selectedId }: { kids: ChildRef[]; selectedId: string | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const selected = kids.find((k) => k.id === selectedId) ?? kids[0];

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!selected) return null;
  const pill = "flex h-10 items-center gap-2 rounded-full border border-line bg-white pl-1.5 pr-3 text-[13px] text-ink dark:border-gray-600 dark:bg-gray-800 dark:text-white";

  if (kids.length === 1) {
    return (
      <p className={`${pill} hidden sm:flex`}>
        <Dot name={selected.name} />
        <span className="sr-only">Showing </span>
        {firstName(selected.name)}
      </p>
    );
  }

  const choose = (id: string) => {
    rememberChild(id);
    setOpen(false);
    router.refresh();
  };

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" className={`${pill} min-h-11`}>
        <Dot name={selected.name} />
        <span className="sr-only">Child: </span>
        {/* Review 3: on a phone the initials stand for the name, so the header fits 390 px. */}
        <span className="sr-only sm:not-sr-only">{firstName(selected.name)}</span>
        <ChevronDown className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
      </button>
      {open && (
        <ul className="absolute right-0 top-full z-50 mt-2 w-60 rounded-[14px] border border-line bg-white p-2 shadow-popover dark:border-gray-700 dark:bg-gray-800">
          {kids.map((k) => (
            <li key={k.id}>
              <button
                type="button"
                onClick={() => choose(k.id)}
                aria-pressed={k.id === selected.id}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm text-ink hover:bg-subtle dark:text-gray-100 dark:hover:bg-gray-700"
              >
                <Dot name={k.name} />
                <span className="flex-1 truncate">{k.name}</span>
                {k.id === selected.id && <Check className="h-4 w-4 text-[var(--role)]" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

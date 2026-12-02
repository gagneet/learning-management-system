"use client";
// @featuretrace:page-templates — Print button for template H (document) pages; hidden when printing.
// Layer: frontend
// Related: components/templates/DocPage.tsx
import { Printer } from "lucide-react";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line-hover bg-white px-4 text-sm text-ink hover:border-ink-3 print:hidden dark:border-gray-600 dark:bg-gray-800 dark:text-white"
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}

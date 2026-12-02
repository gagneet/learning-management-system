// @featuretrace:marketing-site — Striped screenshot slot for feature pages, until real product screenshots are supplied.
// Layer: frontend
// Related: components/marketing/FeatureTemplate.tsx, design_handoff_aetherlearn/README.md (striped placeholders)
import { ImageIcon } from "lucide-react";

export function ScreenshotSlot({ caption }: { caption: string }) {
  return (
    <figure className="flex flex-col gap-2">
      <div className="flex aspect-[16/10] items-center justify-center rounded-card border border-dashed border-line-hover bg-[repeating-linear-gradient(135deg,#F3F1EC_0_10px,#FBFAF7_10px_20px)] dark:border-gray-600 dark:bg-[repeating-linear-gradient(135deg,#1F2937_0_10px,#111827_10px_20px)]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200">
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          Screenshot
        </span>
      </div>
      <figcaption className="text-[13px] text-ink-2 dark:text-gray-300">{caption}</figcaption>
    </figure>
  );
}

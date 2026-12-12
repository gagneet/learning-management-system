// @featuretrace:marketing-site — Closing call to action on marketing pages: book a demo or read the docs.
// Layer: frontend
// Related: components/marketing/HomeContent.tsx, components/marketing/DashboardOr.tsx (WEB-9: signed in → Go to dashboard), components/marketing/FeatureIndex.tsx
import Link from "next/link";
import { Column } from "./MarketingShell";
import { DashboardOr } from "./DashboardOr";

const bandPill =
  "inline-flex min-h-11 items-center rounded-full bg-white px-5 text-[15px] font-medium text-ink transition-colors duration-150 hover:bg-[#E8E4DC]";

export function DemoBand({
  title = "See it with your own centre in mind",
  lead = "Tell us how your centre runs its sessions and we will walk you through the parts that matter to you.",
}: { title?: string; lead?: string }) {
  return (
    <section aria-labelledby="demo-title" className="bg-ink text-white dark:bg-gray-800">
      <Column className="flex flex-col gap-6 py-14 md:flex-row md:items-center md:justify-between">
        <div className="flex max-w-[620px] flex-col gap-2">
          <h2 id="demo-title" className="text-[28px] font-semibold tracking-[-0.02em]">
            {title}
          </h2>
          <p className="text-[15px] leading-relaxed text-[#D5D9E0]">{lead}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <DashboardOr className={bandPill}>
            <Link href="/contact#book" className={bandPill}>
              Book a demo
            </Link>
          </DashboardOr>
          <Link
            href="/docs"
            className="inline-flex min-h-11 items-center rounded-full border border-[#5A6474] px-5 text-[15px] font-medium text-white transition-colors duration-150 hover:border-white"
          >
            Read the documentation
          </Link>
        </div>
      </Column>
    </section>
  );
}

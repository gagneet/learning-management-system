// @featuretrace:marketing-site — Login split screen, left half: brand panel with the logo (home link) and what the product is for.
// Layer: frontend
// Related: app/login/page.tsx
// Tests: tests/api/marketing-pages.test.ts
import Link from "next/link";
import Image from "next/image";
import { Check } from "lucide-react";

const FACTS = [
  "Hybrid sessions: students in the room and online, each on their own lesson.",
  "Families see levels, attendance and tutor notes after each session.",
  "Staff changes are recorded in an audit log.",
];

export function LoginAside() {
  return (
    <aside aria-label="About AetherLearn" className="flex flex-col gap-10 bg-ink px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:justify-between lg:py-12 xl:px-14">
      <Link href="/" aria-label="AetherLearn home" className="flex min-h-11 items-center self-start rounded-[10px] bg-white px-2.5 py-1.5">
        <Image src="/aetherlearn-header-logo.png" alt="AetherLearn" width={136} height={34} className="block h-[30px] w-auto" priority />
      </Link>
      <div className="hidden max-w-[460px] flex-col gap-6 lg:flex">
        <p className="text-[34px] font-semibold leading-[1.15] tracking-[-0.02em]">Small-group tutoring, in the room and online at once.</p>
        <ul className="flex flex-col gap-3 text-[15px] leading-relaxed text-[#D5D9E0]">
          {FACTS.map((f) => (
            <li key={f} className="flex gap-2.5">
              <Check className="mt-1 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
              {f}
            </li>
          ))}
        </ul>
      </div>
      <nav aria-label="Legal" className="hidden flex-wrap gap-x-5 text-[13px] text-[#D5D9E0] lg:flex">
        {[
          { href: "/support", label: "Help & support" },
          { href: "/privacy", label: "Privacy policy" },
          { href: "/terms", label: "Terms of service" },
        ].map((l) => (
          <Link key={l.href} href={l.href} prefetch={false} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-white hover:underline">
            {l.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

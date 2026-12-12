// @featuretrace:p7-admin — My profile (template F), the same page for every role: who you are, your details form, and role facts.
// Layer: router
// Data flow: auth() → prisma.user (own record + role relations) → ProfileForm (PATCH /api/users/me) + read-only sections
// Related: app/dashboard/profile/ProfileForm.tsx, lib/profile-rules.ts, components/ui/RoleChip.tsx
import { formatInZone } from "@/lib/academic/timezone";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { masteryPoints } from "@/lib/config/gamification";
import { gamificationFor } from "@/lib/gamification-settings";
import { ageInYears, studentMayWriteFreeText } from "@/lib/profile-rules";
import { ROLE_TINTS } from "@/lib/design/tokens";
import { FormPage, FormSection } from "@/components/templates";
import { RoleChip } from "@/components/ui/RoleChip";
import { Chip } from "@/components/ui/Chip";
import ProfileForm from "./ProfileForm";
import { centreTimezone } from "@/lib/academic/route-helpers";

const dateText = (d: Date | null | undefined) => (d ? formatInZone(d, "UTC", "date") : "Not set");
const initials = (name: string) => name.split(" ").filter(Boolean).map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
const dt = "text-[13px] text-ink-2 dark:text-gray-300";
const dd = "text-sm font-medium text-ink dark:text-white";

export default async function ProfilePage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user: sessionUser } = session;
  const { enabled: rewards } = await gamificationFor(sessionUser.centerId);

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    include: {
      center: { select: { name: true, slug: true } },
      academicProfile: true,
      gamificationProfile: { select: { xp: true, totalXP: true } },
      _count: { select: { badgeAwards: { where: { badge: { isActive: true } } } } },
      parent: { select: { id: true, name: true, email: true } },
      children: { select: { id: true, name: true, email: true, role: true } },
      taughtCourses: { select: { id: true, title: true, status: true }, take: 10 },
      enrollments: { include: { course: { select: { id: true, title: true, slug: true } } }, take: 5, orderBy: { enrolledAt: "desc" } },
    },
  });
  if (!user) redirect("/login");

  const isStudent = user.role === "STUDENT";
  const now = new Date();
  const tz = await centreTimezone(user.centerId);
  const age = ageInYears(user.dateOfBirth, now, tz);
  const tint = ROLE_TINTS[user.role];
  // Students get the initials placeholder, never an uploaded picture (and no avatar URL field).
  const photo = !isStudent && user.avatar ? user.avatar : null;
  const facts: [string, string][] = [
    ["Date of birth", `${dateText(user.dateOfBirth)}${age !== null ? ` (${age})` : ""}`],
    ["Member since", dateText(user.createdAt)],
    ...(user.parent ? ([["Parent", user.parent.name ?? user.parent.email]] as [string, string][]) : []),
  ];

  return (
    <FormPage audience={isStudent ? "student" : "staff"} eyebrow={user.center.name} title="My profile">
      <section aria-label="You" className="flex flex-col gap-4 rounded-card border border-line bg-white px-5 py-5 dark:border-gray-700 dark:bg-gray-800 sm:flex-row sm:items-center">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar URL; next/image needs a fixed remote host
          <img src={photo} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-semibold" style={{ background: tint?.pill ?? "#F3F1EC", color: tint?.ink ?? "#4A5260" }}>
            {initials(user.name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-ink dark:text-white">{user.name}</p>
          <p className="truncate text-[13px] text-ink-2 dark:text-gray-300">{user.email}</p>
          <p className="mt-2 flex flex-wrap gap-1.5">
            <RoleChip role={user.role} />
            <Chip>{user.center.name}</Chip>
          </p>
        </div>
      </section>

      {user.bio && studentMayWriteFreeText(user.role, user.dateOfBirth, now, tz) && (
        <FormSection as="section" id="about" title="About me">
          <p className="whitespace-pre-line text-sm text-ink dark:text-gray-100">{user.bio}</p>
        </FormSection>
      )}

      <ProfileForm
        initial={{
          name: user.name,
          bio: user.bio ?? "",
          avatar: user.avatar ?? "",
          dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().slice(0, 10) : "",
          languagePreference: user.languagePreference,
        }}
        freeText={studentMayWriteFreeText(user.role, user.dateOfBirth, now, tz)}
        ownAvatar={!isStudent}
        ownBirthDate={!isStudent}
        birthDateText={dateText(user.dateOfBirth)}
      />

      <FormSection as="section" id="account" title="Account">
        <dl className="grid gap-3 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className={dt}>{k}</dt>
              <dd className={dd}>{v}</dd>
            </div>
          ))}
        </dl>
      </FormSection>

      {isStudent && user.academicProfile && (
        <FormSection as="section" id="learning" title="Learning ages" description="From your latest assessments">
          <dl className="grid gap-3 sm:grid-cols-3">
            {([
              ["Reading age", user.academicProfile.readingAge],
              ["Numeracy age", user.academicProfile.numeracyAge],
              ["Spelling age", user.academicProfile.spellingAge],
            ] as const).map(([k, v]) => (
              <div key={k}>
                <dt className={dt}>{k}</dt>
                <dd className={dd}>{v ? `${v} years` : "Not assessed"}</dd>
              </div>
            ))}
          </dl>
        </FormSection>
      )}

      {isStudent && rewards && user.gamificationProfile && (
        <FormSection as="section" id="rewards" title="Rewards">
          {/* R2-6: the same number and name as My awards; no points-derived level (research rule 5). */}
          <dl className="grid gap-3 sm:grid-cols-3">
            {([
              ["Mastery points", masteryPoints(user.gamificationProfile)],
              ["Badges", user._count.badgeAwards],
            ] as const).map(([k, v]) => (
              <div key={k}>
                <dt className={dt}>{k}</dt>
                <dd className="font-mono text-xl font-semibold text-ink dark:text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </FormSection>
      )}

      {user.role === "TEACHER" && (
        <FormSection as="section" id="courses" title={`Courses (${user.taughtCourses.length})`}>
          {user.taughtCourses.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line-soft dark:divide-gray-700">
              {user.taughtCourses.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm text-ink dark:text-gray-100">
                  {c.title}
                  <Chip>{c.status.charAt(0) + c.status.slice(1).toLowerCase()}</Chip>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-2 dark:text-gray-300">No courses yet.</p>
          )}
        </FormSection>
      )}

      {user.role === "PARENT" && (
        <FormSection as="section" id="children" title={`Children (${user.children.length})`}>
          {user.children.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line-soft dark:divide-gray-700">
              {user.children.map((c) => (
                <li key={c.id} className="py-2">
                  <p className="text-sm font-medium text-ink dark:text-white">{c.name}</p>
                  <p className="text-xs text-ink-2 dark:text-gray-300">{c.email}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-2 dark:text-gray-300">No children linked.</p>
          )}
        </FormSection>
      )}
    </FormPage>
  );
}

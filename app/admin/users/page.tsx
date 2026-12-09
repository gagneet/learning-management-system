// @featuretrace:list-toolkit — Admin users: search name/email, role filter, sortable columns, pages (UX-7a; was uncapped).
// @featuretrace:p7-admin — Template B: role chips in their role tints (ASSESSOR included); the role filter lists every Role.
// Layer: frontend
// Data flow: searchParams → parseListParams(ADMIN_USERS_SPEC) → adminUsersWhere (centre-scoped) → table
// Related: lib/list-specs.ts, components/list/*, components/ui/RoleChip.tsx, components/templates/ListPage.tsx
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { DEFAULT_TIMEZONE, formatInZone } from "@/lib/academic/timezone";
import { prisma } from "@/lib/prisma";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { ADMIN_USERS_SPEC, adminUsersWhere } from "@/lib/list-specs";
import { roleLabel } from "@/lib/navigation";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { DataTable, ListPage, TD, TH, primaryButton, secondaryButton } from "@/components/templates";
import { STAFF_MANAGERS } from "@/lib/staff";
import Link from "next/link";
import { RoleChip } from "@/components/ui/RoleChip";
import { ROLE_TINTS } from "@/lib/design/tokens";

const BASE = "/admin/users";
const ORDER = {
  name: (d: "asc" | "desc") => [{ name: d }],
  joined: (d: "asc" | "desc") => [{ createdAt: d }],
  role: (d: "asc" | "desc") => [{ role: d }, { name: "asc" as const }],
};
const initials = (name: string) => name.split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "?";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;

  // Only admins can access this page
  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role)) {
    redirect("/dashboard");
  }

  const p = parseListParams(await searchParams, ADMIN_USERS_SPEC);
  const { current, filtered, stateKey } = listState(p, ADMIN_USERS_SPEC);
  const where = adminUsersWhere(user, p);
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: { id: true, email: true, name: true, role: true, createdAt: true, deactivatedAt: true, center: { select: { id: true, name: true, timezone: true } } },
      orderBy: ORDER[p.sort](p.dir),
      skip: p.skip,
      take: p.take,
    }),
  ]);

  return (
    <ListPage
      eyebrow={user.role === "SUPER_ADMIN" ? "All centres" : user.centerName}
      title="Users"
      description="Everyone with a sign-in, by role. Search, filter by role, or sort a column. Open a name to edit them."
      actions={
        // R2-5a: families (centre admin, supervisor); R2-5c: import them from a CSV; R2-5b: staff (centre admin).
        <span className="flex flex-wrap gap-2">
          <Link href="/admin/users/families/new" className={primaryButton}>
            Add family
          </Link>
          <Link href="/admin/users/import" className={secondaryButton}>
            Import families
          </Link>
          {STAFF_MANAGERS.includes(user.role as Role) && (
            <Link href="/admin/users/staff/new" className={secondaryButton}>
              Add staff
            </Link>
          )}
        </span>
      }
      toolbar={
        <ListToolbar
          id="users"
          label="Users"
          searchLabel="Search name or email"
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={total}
          noun={["user", "users"]}
          selects={[{ name: "role", label: "Role", value: p.filters.role, any: "All roles", options: Object.values(Role).map((r) => [r, roleLabel(r)] as const) }]}
        >
          {current.sort && <input type="hidden" name="sort" value={current.sort} />}
          {current.dir && <input type="hidden" name="dir" value={current.dir} />}
        </ListToolbar>
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {users.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No users yet." />
      ) : (
        <DataTable caption="Users. Column headers with links sort the table." minWidth={720}>
          <thead>
            <tr>
              <SortHeader label="User" sortKey="name" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="asc" className={TH} />
              <th scope="col" className={TH}>Email</th>
              <SortHeader label="Role" sortKey="role" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="asc" className={TH} />
              <th scope="col" className={TH}>Centre</th>
              <SortHeader label="Joined" sortKey="joined" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="desc" className={TH} />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const tint = ROLE_TINTS[u.role];
              return (
                <tr key={u.id} className="hover:bg-paper dark:hover:bg-gray-700/50">
                  <td className={TD}>
                    <span className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                        style={{ background: tint?.pill ?? "#F3F1EC", color: tint?.ink ?? "#4A5260" }}
                      >
                        {initials(u.name)}
                      </span>
                      <span>
                        <Link href={`${BASE}/${u.id}`} className="font-medium underline-offset-4 hover:underline">{u.name}</Link>
                        {u.deactivatedAt && <span className="ml-2 text-xs text-ink-3 dark:text-gray-400">Deactivated</span>}
                      </span>
                    </span>
                  </td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{u.email}</td>
                  <td className={TD}>
                    <RoleChip role={u.role} />
                  </td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{u.center.name}</td>
                  <td className={`${TD} whitespace-nowrap font-mono text-xs text-ink-2 dark:text-gray-300`}>{formatInZone(u.createdAt, u.center?.timezone ?? DEFAULT_TIMEZONE, "numericDate")}</td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}

// @featuretrace:awards-catalogue — AUD-ui-3: "Prize catalogue": the centre's prizes, with add, edit, archive, put back, delete.
// Layer: frontend
// Data flow: auth() → rbac REWARD_CATALOGUE_MANAGE → parseListParams(AWARDS_SPEC) → awardsWhere (the caller's centre) → Award rows
//            → AwardForm / AwardActions → /api/v1/awards (centre-scoped)
// Related: components/rewards/AwardForm.tsx, lib/rewards/catalogue.ts, lib/list-specs.ts (AWARDS_SPEC)
// Tests: tests/api/awards-catalogue.test.ts
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { AWARDS_SPEC, awardsWhere } from "@/lib/list-specs";
import { AWARD_TYPE_LABEL, catalogueWhere } from "@/lib/rewards/catalogue";
import { gamificationFor } from "@/lib/gamification-settings";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import ListToolbar, { textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { Card } from "@/components/ui/Card";
import { Banner } from "@/components/ui/Banner";
import { Chip } from "@/components/ui/Chip";
import { AwardActions, AwardForm } from "@/components/rewards/AwardForm";

const BASE = "/dashboard/supervisor/rewards/catalogue";

export default async function PrizeCataloguePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.REWARD_CATALOGUE_MANAGE)) redirect("/dashboard");
  const { user } = session;

  const sp = await searchParams;
  const p = parseListParams(sp, AWARDS_SPEC);
  const { current, filtered, stateKey } = listState(p, AWARDS_SPEC);
  // A super admin working in a centre sees that centre's catalogue.
  const scope = user.centerId ? { centreId: user.centerId } : catalogueWhere(user);
  const where = awardsWhere(scope, p);
  const editId = typeof sp.edit === "string" ? sp.edit : undefined;

  const [tz, shop, total, rows, editing] = await Promise.all([
    centreTimezone(user.centerId),
    gamificationFor(user.centerId),
    prisma.award.count({ where }),
    prisma.award.findMany({
      where,
      include: { _count: { select: { redemptions: true } } },
      orderBy: p.sort === "name" ? { name: p.dir } : [{ xpCost: p.dir }, { name: "asc" }],
      skip: p.skip,
      take: p.take,
    }),
    editId ? prisma.award.findFirst({ where: { id: editId, ...scope } }) : null,
  ]);
  const canTurnOn = hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE);
  const clearHref = BASE;
  const closeEdit = listHref(BASE, current, {});

  return (
    <ListPage
      eyebrow="Rewards"
      title="Prize catalogue"
      description="The prizes students can choose with their Mastery points. Archive a prize to take it off the shelf; prizes already chosen can still be handed out."
      actions={<Link href="/dashboard/supervisor/rewards" className={textLink}>Rewards to hand out</Link>}
      toolbar={
        <>
          {!shop.prizeShop && (
            <Banner tone="info" action={canTurnOn && <Link href="/admin/settings#rewards">Centre Settings</Link>}>
              Your centre&apos;s prize shop is off, so students don&apos;t see these prizes.{" "}
              {canTurnOn ? "Turn it on in Centre Settings, Rewards." : "A centre admin can turn it on in Centre Settings."}
            </Banner>
          )}
          <Card>
            <h2 className="mb-3 text-base font-semibold text-ink dark:text-white">{editing ? `Edit “${editing.name}”` : "Add a prize"}</h2>
            <AwardForm key={editing?.id ?? "new"} award={editing ?? undefined} doneHref={closeEdit} />
          </Card>
          <ListToolbar
            id="prizes"
            label="Prizes"
            searchLabel="Search prize names"
            stateKey={stateKey}
            clearHref={clearHref}
            filtered={filtered}
            total={total}
            noun={["prize", "prizes"]}
            selects={[
              { name: "shelf", label: "Show", value: p.filters.shelf, any: "On the shelf", options: [["archived", "Archived"], ["all", "All"]] },
              { name: "sort", label: "Sort by", value: p.sort, options: [["cost", "Points"], ["name", "Name"]] },
            ]}
          />
        </>
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {rows.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={clearHref} none="No prizes yet. Add the first one above." />
      ) : (
        <DataTable caption="Prizes" minWidth={760}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Prize</th>
              <th scope="col" className={TH}>Points</th>
              <th scope="col" className={TH}>In stock</th>
              <th scope="col" className={TH}>Chosen</th>
              <th scope="col" className={TH}>Updated</th>
              <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td className={TD}>
                  <span className="font-semibold">{a.name}</span>
                  {!a.isActive && <Chip bg="#F3F1EC" ink="#4A5260" className="ml-2 !text-xs">Archived</Chip>}
                  <span className="block text-xs text-ink-2 dark:text-gray-300">
                    {AWARD_TYPE_LABEL[a.awardType]}
                    {a.description && ` · ${a.description}`}
                  </span>
                </td>
                <td className={`${TD} font-mono`}>{a.xpCost}</td>
                <td className={TD}>{a.stockQuantity === null ? "Unlimited" : a.stockQuantity === 0 ? "None left" : a.stockQuantity}</td>
                <td className={`${TD} font-mono`}>{a._count.redemptions}</td>
                <td className={TD}>{formatInZone(a.updatedAt, tz, "date")}</td>
                <td className={TD}>
                  <AwardActions id={a.id} name={a.name} isActive={a.isActive} chosen={a._count.redemptions} editHref={listHref(BASE, current, { edit: a.id })} />
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}

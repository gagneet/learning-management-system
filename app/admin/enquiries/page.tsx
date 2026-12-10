// @featuretrace:marketing-site — WEB-3: /admin/enquiries, every Book a demo request for the super admin, with status New / Contacted / Closed.
// Layer: frontend
// Data flow: searchParams → parseListParams(ENQUIRIES_SPEC) → enquiriesWhere → Enquiry rows; status form → updateEnquiryStatus (global)
// Related: app/admin/enquiries/actions.ts, lib/list-specs.ts, app/contact/EnquiryForm.tsx
// Tests: tests/api/admin-enquiries.test.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { ENQUIRIES_SPEC, enquiriesWhere } from "@/lib/list-specs";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { yearLabel } from "@/lib/curriculum/terms";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH, inputClass, secondaryButton } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import { updateEnquiryStatus } from "@/app/admin/enquiries/actions";

const BASE = "/admin/enquiries";
const STATUS_LABEL = { NEW: "New", CONTACTED: "Contacted", CLOSED: "Closed" } as const;

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const p = parseListParams(await searchParams, ENQUIRIES_SPEC);
  const { current, filtered, stateKey } = listState(p, ENQUIRIES_SPEC);
  const where = enquiriesWhere(p);
  const [total, rows, timeZone] = await Promise.all([
    prisma.enquiry.count({ where }),
    prisma.enquiry.findMany({ where, orderBy: { createdAt: p.dir }, skip: p.skip, take: p.take }),
    centreTimezone(session.user.centerId),
  ]);

  return (
    <ListPage
      title="Enquiries"
      description="Book a demo requests from the public site, newest first. Mark each one when you have replied."
      toolbar={
        <ListToolbar
          id="enquiries"
          label="Enquiries"
          searchLabel="Search name, email or suburb"
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={total}
          noun={["enquiry", "enquiries"]}
          selects={[
            { name: "status", label: "Status", value: p.filters.status, any: "Any", options: Object.entries(STATUS_LABEL) },
            { name: "dir", label: "Order", value: p.dir, options: [["desc", "Newest first"], ["asc", "Oldest first"]] },
          ]}
        />
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {rows.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No enquiries yet. They arrive here from Book a demo on the public site." />
      ) : (
        <DataTable caption="Enquiries" minWidth={960}>
          <thead>
            <tr>
              <th scope="col" className={TH}>From</th>
              <th scope="col" className={TH}>Contact</th>
              <th scope="col" className={TH}>Details</th>
              <th scope="col" className={TH}>Received</th>
              <th scope="col" className={TH}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className="align-top">
                <td className={TD}>
                  <span className="block font-medium">{e.name}</span>
                  <Chip className="mt-1">{e.kind === "PARENT" ? "Parent" : "Centre"}</Chip>
                </td>
                <td className={TD}>
                  <a href={`mailto:${e.email}`} className="underline underline-offset-4">{e.email}</a>
                  {e.phone && <span className="block text-ink-2 dark:text-gray-300">{e.phone}</span>}
                </td>
                <td className={`${TD} max-w-[360px]`}>
                  {e.yearLevel !== null && <span className="block">{yearLabel(e.yearLevel)}</span>}
                  {e.location && <span className="block text-ink-2 dark:text-gray-300">{e.location}</span>}
                  {e.message && <p className="mt-1 whitespace-pre-line text-ink-2 dark:text-gray-300">{e.message}</p>}
                </td>
                <td className={`${TD} whitespace-nowrap font-mono text-xs text-ink-2 dark:text-gray-300`}>{formatInZone(e.createdAt, timeZone, "dateTime")}</td>
                <td className={TD}>
                  <form action={updateEnquiryStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={e.id} />
                    <label htmlFor={`status-${e.id}`} className="sr-only">Status for {e.name}</label>
                    <select id={`status-${e.id}`} name="status" defaultValue={e.status} className={`${inputClass} w-auto`}>
                      {Object.entries(STATUS_LABEL).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    <button type="submit" className={secondaryButton}>Save</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}

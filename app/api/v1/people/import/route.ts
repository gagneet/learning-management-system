// @featuretrace:people — R2-5c: import families from a CSV: "dry-run" returns a result per row; "apply" does the same in one
// transaction (only when no row has an error) and audits each create and update. No invitations are sent here.
// Layer: router
// Data flow: POST { csv, mode } → familyRequest → readImport → prisma.user.findMany (emails) → planImport → $transaction(create/update) → auditCreate/auditUpdate (centre-scoped)
// Related: lib/people-import.ts, lib/people.ts, app/admin/users/import/page.tsx, app/api/v1/people/[id]/invite/route.ts
// Tests: tests/api/people-import.test.ts
import { NextResponse } from "next/server";
import type { AgeTier } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { studentTier } from "@/lib/student-band";
import { familyRequest, unusablePassword } from "@/lib/people-db";
import { planImport, readImport } from "@/lib/people-import";

type Change = { kind: "create" | "update"; id: string; data: Record<string, unknown> };
const tierOf = (dob: Date, timeZone: string) => studentTier(dob, new Date(), timeZone).toUpperCase() as AgeTier;

export async function POST(request: Request) {
  const r = await familyRequest(request);
  if ("res" in r) return r.res;
  const { user, body, todayKey, timeZone } = r.ok;
  const mode = body.mode;
  if (typeof body.csv !== "string" || (mode !== "dry-run" && mode !== "apply")) {
    return NextResponse.json({ error: "Send the CSV text and a mode (dry-run or apply)." }, { status: 400 });
  }
  const read = readImport(body.csv, todayKey);
  if ("error" in read) return NextResponse.json({ error: read.error }, { status: 400 });
  const ok = read.rows.filter((row) => !row.error);
  const emails = [...new Set(ok.flatMap((row) => [row.parent.email, row.student.email]))];
  const existing = emails.length
    ? await prisma.user.findMany({ where: { email: { in: emails } }, select: { id: true, email: true, role: true, centerId: true, deactivatedAt: true } })
    : [];
  const results = planImport(read.rows, existing, user.centerId);
  if (mode === "dry-run") return NextResponse.json({ results });
  if (results.some((x) => x.error)) return NextResponse.json({ error: "Fix the rows with errors, then apply.", results }, { status: 422 });

  // One unusable hash for every new account in this import (bcrypt per row would take minutes); nobody knows its password,
  // and each person sets their own from an invitation.
  const password = await unusablePassword();
  const changes: Change[] = [];
  const newParents: { id: string; name: string }[] = [];
  await prisma.$transaction(
    async (tx) => {
      const parentIds = new Map(existing.filter((e) => e.role === "PARENT").map((e) => [e.email, e.id]));
      for (const [i, row] of read.rows.entries()) {
        const plan = results[i];
        let parentId = parentIds.get(row.parent.email);
        if (!parentId) {
          const data = { name: row.parent.name, email: row.parent.email, phone: row.parent.phone ?? null, role: "PARENT" as const, centerId: user.centerId };
          const p = await tx.user.create({ data: { ...data, password }, select: { id: true, name: true } });
          parentId = p.id;
          parentIds.set(row.parent.email, p.id);
          newParents.push(p);
          changes.push({ kind: "create", id: p.id, data });
        }
        const { name, dateOfBirth, foundationYear } = row.student;
        if (plan.student === "update" && plan.studentId) {
          // Name, birth date and school year only: the email is the match, the family link and the centre stay.
          const data = { name, dateOfBirth, ageTier: tierOf(dateOfBirth, timeZone), ...(foundationYear !== undefined && { foundationYear }) };
          await tx.user.update({ where: { id: plan.studentId }, data, select: { id: true } });
          changes.push({ kind: "update", id: plan.studentId, data });
        } else {
          const data = { name, email: row.student.email, dateOfBirth, foundationYear: foundationYear ?? null, ageTier: tierOf(dateOfBirth, timeZone), role: "STUDENT" as const, parentId, centerId: user.centerId };
          const s = await tx.user.create({ data: { ...data, password }, select: { id: true } });
          changes.push({ kind: "create", id: s.id, data });
        }
      }
    },
    { timeout: 60_000 },
  );

  const ip = clientIp(request);
  for (const c of changes) {
    const after = { ...c.data, ...(c.data.dateOfBirth instanceof Date && { dateOfBirth: c.data.dateOfBirth.toISOString().slice(0, 10) }), source: "import" };
    if (c.kind === "create") await auditCreate(user.id, user.name ?? "", user.role, "User", c.id, after, user.centerId, ip);
    else await auditUpdate(user.id, user.name ?? "", user.role, "User", c.id, { source: "import" }, after, user.centerId, ip);
  }
  return NextResponse.json({ results, newParents });
}

// @featuretrace:people — R2-5c: families imported from a CSV (one row per student): dry run with a per-row result, then apply.
// Layer: test
// Data flow: tests → parseCsv · readImport · planImport (pure) · POST /api/v1/people/import (dry run, apply)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { IMPORT_COLUMNS, IMPORT_TEMPLATE, parseCsv, planImport, readImport } from "@/lib/people-import";
import { POST as importPeople } from "@/app/api/v1/people/import/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/prisma", () => {
  const p = {
    user: { findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const NOW = new Date("2026-12-09T01:00:00Z");
const today = "2026-12-09";
const as = (role: string, id = "boss", centerId = "c1") => m(auth).mockResolvedValue({ user: { id, name: role, email: `${id}@x`, role, centerId } });
const req = (body: unknown) => new NextRequest("http://localhost/api", { method: "POST", body: JSON.stringify(body) });
const HEAD = IMPORT_COLUMNS.join(",");
const csv = (...rows: string[]) => [HEAD, ...rows].join("\r\n");
const FAMILY = csv(
  'Ann Lee,ann@b.co,0400 000 000,Sam Lee,sam@b.co,2016-03-04,4',
  '"Ann Lee",ANN@b.co,0400 000 000,"Lee, Jo",jo@b.co,2019-07-08,F',
);

let ids = 0;
beforeEach(() => {
  vi.clearAllMocks();
  ids = 0;
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  m(prisma.user.findMany).mockResolvedValue([]);
  m(prisma.user.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: `new${++ids}`, name: data.name }));
  m(prisma.user.update).mockImplementation(async ({ where }: { where: { id: string } }) => ({ id: where.id }));
});
afterEach(() => vi.useRealTimers());

describe("parseCsv (RFC 4180)", () => {
  it("quotes, doubled quotes, commas and line breaks in a cell, CRLF or LF, a BOM, blank lines skipped", () => {
    expect(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\n\n"two\nlines",z\n')).toEqual([["a", "b"], ["x, y", 'say "hi"'], ["two\nlines", "z"]]);
  });
  it("the template is a header and an example row in the import's own columns", () => {
    const [head, example] = parseCsv(IMPORT_TEMPLATE);
    expect(head).toEqual([...IMPORT_COLUMNS]);
    expect(example).toHaveLength(IMPORT_COLUMNS.length);
    expect("rows" in readImport(IMPORT_TEMPLATE, today)).toBe(true);
  });
});

describe("readImport / planImport (pure)", () => {
  it("negative: an unknown column refuses the file and names it", () => {
    expect(readImport(`${HEAD},favourite_colour\r\nAnn,ann@b.co,,Sam,sam@b.co,2016-03-04,4,blue`, today)).toEqual({
      error: expect.stringContaining("favourite_colour"),
    });
  });
  it("negative: a row with more cells than columns, a missing field, a bad or future date, a bad school year", () => {
    const r = readImport(csv(
      "Ann,ann@b.co,,Sam,sam@b.co,2016-03-04,4,extra",
      "Ann,ann@b.co,,,kid@b.co,2016-03-04,4",
      "Ann,ann@b.co,,Kid,kid2@b.co,2016-02-30,4",
      "Ann,ann@b.co,,Kid,kid3@b.co,2027-01-01,4",
      "Ann,ann@b.co,,Kid,kid4@b.co,2016-03-04,Year 4",
    ), today);
    if (!("rows" in r)) throw new Error(r.error);
    expect(r.rows.map((x) => [x.line, x.error])).toEqual([
      [2, expect.stringMatching(/more cells/)],
      [3, "Student: Write their name."],
      [4, "Student: That date isn't valid."],
      [5, "Student: The date of birth can't be in the future."],
      [6, expect.stringMatching(/school year/i)],
    ]);
  });
  it("negative: the same student email twice in the file, or a student using a parent's email, is a row error", () => {
    const r = readImport(csv(
      "Ann,ann@b.co,,Sam,sam@b.co,2016-03-04,4",
      "Bob,bob@b.co,,Sam Two,SAM@b.co,2016-03-04,4",
      "Cat,cat@b.co,,Cat Jr,ann@b.co,2016-03-04,4",
    ), today);
    if (!("rows" in r)) throw new Error(r.error);
    expect(r.rows[0].error).toBeUndefined();
    expect(r.rows[1].error).toMatch(/already in this file/);
    expect(r.rows[2].error).toMatch(/already in this file/);
  });
  it("edge: twins with the same name (an email each) are two students under one parent", () => {
    const r = readImport(csv("Ann,ann@b.co,,Max Lee,max1@b.co,2017-01-01,3", "Ann,ann@b.co,,Max Lee,max2@b.co,2017-01-01,3"), today);
    if (!("rows" in r)) throw new Error(r.error);
    expect(planImport(r.rows, [], "c1").map((x) => [x.parent, x.student, x.error])).toEqual([["create", "create", undefined], ["reuse", "create", undefined]]);
  });
  it("edge: a student or parent of another centre (or another role) is a row error, never touched; a same-centre student is updated", () => {
    const r = readImport(csv(
      "Ann,ann@b.co,,Sam,sam@b.co,2016-03-04,4",
      "Ann,ann@b.co,,Jo,jo@b.co,2016-03-04,4",
      "Tess,tutor@b.co,,Kim,kim@b.co,2016-03-04,4",
      "Pat,pat@b.co,,Lee,lee@b.co,2016-03-04,4",
    ), today);
    if (!("rows" in r)) throw new Error(r.error);
    const existing = [
      { id: "s1", email: "sam@b.co", role: "STUDENT" as const, centerId: "c2", deactivatedAt: null },
      { id: "s2", email: "jo@b.co", role: "STUDENT" as const, centerId: "c1", deactivatedAt: null },
      { id: "t1", email: "tutor@b.co", role: "TEACHER" as const, centerId: "c1", deactivatedAt: null },
      { id: "p9", email: "pat@b.co", role: "PARENT" as const, centerId: "c2", deactivatedAt: null },
    ];
    const plan = planImport(r.rows, existing, "c1");
    expect(plan[1]).toMatchObject({ parent: "create", student: "update", studentId: "s2" });
    // A-L8: one answer for every foreign match, so a CSV can't probe which centre or role an address belongs to.
    expect(plan[0].error).toBe("The student's email is already in use.");
    expect(plan[2].error).toBe("The parent's email is already in use.");
    expect(plan[3].error).toBe("The parent's email is already in use.");
    expect(plan.map((x) => x.error ?? "").join(" ")).not.toMatch(/centre|role/);
  });
});

describe("POST /api/v1/people/import", () => {
  it("positive: dry run then apply creates the family and two children with the same results, audited", async () => {
    as("CENTER_SUPERVISOR");
    const dry = await importPeople(req({ csv: FAMILY, mode: "dry-run" }));
    expect(dry.status).toBe(200);
    const dryJson = await dry.json();
    expect(prisma.user.create).not.toHaveBeenCalled();
    expect(dryJson.results.map((x: { parent: string; student: string }) => [x.parent, x.student])).toEqual([["create", "create"], ["reuse", "create"]]);

    const applied = await importPeople(req({ csv: FAMILY, mode: "apply" }));
    expect(applied.status).toBe(200);
    const json = await applied.json();
    expect(json.results).toEqual(dryJson.results);
    expect(json.newParents).toEqual([{ id: "new1", name: "Ann Lee" }]);
    const creates = m(prisma.user.create).mock.calls.map((c) => c[0].data);
    expect(creates.map((d) => [d.role, d.email, d.centerId, d.parentId])).toEqual([
      ["PARENT", "ann@b.co", "c1", undefined],
      ["STUDENT", "sam@b.co", "c1", "new1"],
      ["STUDENT", "jo@b.co", "c1", "new1"],
    ]);
    expect(creates[2]).toMatchObject({ name: "Lee, Jo", foundationYear: 2026, dateOfBirth: new Date("2019-07-08T00:00:00Z") });
    expect(creates[0].password).toMatch(/^\$2[aby]\$/);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(auditCreate).toHaveBeenCalledTimes(3);
  });
  it("positive: an existing student in this centre is updated (name, birth date, school year) and audited", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findMany).mockResolvedValue([
      { id: "par", email: "ann@b.co", role: "PARENT", centerId: "c1", deactivatedAt: null },
      { id: "s2", email: "sam@b.co", role: "STUDENT", centerId: "c1", deactivatedAt: null },
    ]);
    const res = await importPeople(req({ csv: csv("Ann Lee,ann@b.co,,Sam Lee,sam@b.co,2016-03-04,4"), mode: "apply" }));
    expect(res.status).toBe(200);
    expect(prisma.user.create).not.toHaveBeenCalled();
    expect(m(prisma.user.update).mock.calls[0][0]).toMatchObject({ where: { id: "s2" }, data: { name: "Sam Lee", foundationYear: 2022 } });
    expect(m(prisma.user.update).mock.calls[0][0].data.email).toBeUndefined();
    expect(auditUpdate).toHaveBeenCalledTimes(1);
  });
  it("negative: apply with any row in error changes nothing; a tutor is refused; a centre in the body is refused; too many rows", async () => {
    as("CENTER_ADMIN");
    const bad = await importPeople(req({ csv: csv("Ann,ann@b.co,,Sam,sam@b.co,2016-03-04,4", "Ann,ann@b.co,,Sam,sam@b.co,2016-03-04,4"), mode: "apply" }));
    expect(bad.status).toBe(422);
    expect((await bad.json()).results[1].error).toMatch(/already in this file/);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect((await importPeople(req({ csv: FAMILY, mode: "apply", centreId: "c2" }))).status).toBe(400);
    expect((await importPeople(req({ csv: `${HEAD},colour\r\n`, mode: "dry-run" }))).status).toBe(400);
    const many = csv(...Array.from({ length: 501 }, (_, i) => `Ann,ann@b.co,,Kid ${i},k${i}@b.co,2016-03-04,4`));
    expect((await importPeople(req({ csv: many, mode: "dry-run" }))).status).toBe(400);
    as("TEACHER");
    expect((await importPeople(req({ csv: FAMILY, mode: "dry-run" }))).status).toBe(403);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});

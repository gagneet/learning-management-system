// @featuretrace:people — R2-5c: the family import (pure): the CSV template, an RFC 4180 parser, each row checked with personFields,
// then a plan per row (create or reuse the parent, create or update the student) against the people who already exist.
// Layer: domain
// Data flow: CSV text → parseCsv → readImport (columns, personFields, duplicates in the file) → planImport (existing users) → POST /api/v1/people/import (centre-scoped)
// Related: lib/people.ts, app/api/v1/people/import/route.ts, app/admin/users/import/page.tsx
// Tests: tests/api/people-import.test.ts
import type { Role } from "@prisma/client";
import { personFields, type PersonData } from "@/lib/people";

export const IMPORT_COLUMNS = ["parent_name", "parent_email", "parent_phone", "student_name", "student_email", "date_of_birth", "school_year"] as const;
type Column = (typeof IMPORT_COLUMNS)[number];
const OPTIONAL: readonly Column[] = ["parent_phone", "school_year"];
export const IMPORT_MAX_ROWS = 500;
export const IMPORT_TEMPLATE = `${IMPORT_COLUMNS.join(",")}\r\nAnn Lee,ann.lee@example.com,0400 000 000,Sam Lee,sam.lee@example.com,2016-03-04,4\r\n`;

/** RFC 4180: quoted cells may hold commas, line breaks and doubled quotes; CRLF or LF; a BOM and blank lines are dropped. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  const endRow = () => {
    row.push(cell);
    if (row.length > 1 || row[0] !== "") rows.push(row);
    row = [];
    cell = "";
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (s[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") endRow();
    else if (c !== "\r") cell += c;
  }
  if (cell !== "" || row.length) endRow();
  return rows;
}

export interface ImportRow {
  /** Line in the file (the header is line 1). */
  line: number;
  parent: PersonData & { name: string; email: string };
  student: PersonData & { name: string; email: string; dateOfBirth: Date };
  error?: string;
}

/** The whole file is refused (unknown or missing column, no rows, too many), or each row is read with its own error. */
export function readImport(text: string, todayKey: string): { error: string } | { rows: ImportRow[] } {
  const [head, ...body] = parseCsv(text);
  if (!head) return { error: "The file is empty." };
  const cols = head.map((h) => h.trim().toLowerCase());
  const unknown = cols.filter((c) => !(IMPORT_COLUMNS as readonly string[]).includes(c));
  if (unknown.length) return { error: `Unknown column: ${unknown.join(", ")}. Use the template's columns: ${IMPORT_COLUMNS.join(", ")}.` };
  const missing = IMPORT_COLUMNS.filter((c) => !OPTIONAL.includes(c) && !cols.includes(c));
  if (missing.length) return { error: `Missing column: ${missing.join(", ")}.` };
  if (body.length === 0) return { error: "There are no rows under the header." };
  if (body.length > IMPORT_MAX_ROWS) return { error: `Import at most ${IMPORT_MAX_ROWS} rows at a time.` };

  const studentEmails = new Set<string>();
  const parentEmails = new Set<string>();
  const rows = body.map((cells, i): ImportRow => {
    const line = i + 2;
    const get = (c: Column) => (cols.indexOf(c) < 0 ? "" : (cells[cols.indexOf(c)] ?? "").trim());
    const empty = { line, parent: { name: "", email: "" }, student: { name: get("student_name"), email: "", dateOfBirth: new Date(NaN) } };
    if (cells.length > cols.length) return { ...empty, error: "This row has more cells than the header has columns." };

    const p = personFields({ name: get("parent_name"), email: get("parent_email"), ...(get("parent_phone") && { phone: get("parent_phone") }) }, "PARENT", todayKey, true);
    if ("error" in p) return { ...empty, error: `Parent: ${p.error}` };
    const year = get("school_year");
    if (year && !/^(f|\d{1,2})$/i.test(year)) return { ...empty, error: "School year: use F for Foundation or 1 to 12." };
    const s = personFields(
      { name: get("student_name"), email: get("student_email"), dateOfBirth: get("date_of_birth"), ...(year && { schoolYear: /^f$/i.test(year) ? 0 : Number(year) }) },
      "STUDENT", todayKey, true,
    );
    if ("error" in s) return { ...empty, error: `Student: ${s.error}` };
    const row = { line, parent: p.data, student: s.data } as ImportRow;
    const se = row.student.email;
    if (studentEmails.has(se) || parentEmails.has(se) || se === row.parent.email || studentEmails.has(row.parent.email)) {
      return { ...row, error: "That email is already in this file for someone else." };
    }
    studentEmails.add(se);
    parentEmails.add(row.parent.email);
    return row;
  });
  return { rows };
}

export interface ExistingPerson {
  id: string;
  email: string;
  role: Role;
  centerId: string;
  deactivatedAt: Date | null;
}

export interface ImportResult {
  line: number;
  name: string;
  parent?: "create" | "reuse";
  student?: "create" | "update";
  /** Set when the parent / student already exists. */
  parentId?: string;
  studentId?: string;
  error?: string;
}

/** What each row would do in `centreId`. Another centre's people (or someone of another role) are a row error, never touched. */
export function planImport(rows: ImportRow[], existing: ExistingPerson[], centreId: string): ImportResult[] {
  const byEmail = new Map(existing.map((e) => [e.email, e]));
  const newParents = new Set<string>();
  return rows.map((r) => {
    const base = { line: r.line, name: r.student.name };
    if (r.error) return { ...base, error: r.error };
    const par = byEmail.get(r.parent.email);
    if (par && (par.role !== "PARENT" || par.centerId !== centreId)) return { ...base, error: "The parent's email belongs to someone in another role or centre." };
    if (par?.deactivatedAt) return { ...base, error: "This parent's account is deactivated. Reactivate it first." };
    const stu = byEmail.get(r.student.email);
    if (stu && stu.role === "STUDENT" && stu.centerId !== centreId) return { ...base, error: "This student is in another centre. Moving a student between centres isn't done by import." };
    if (stu && stu.role !== "STUDENT") return { ...base, error: "The student's email belongs to someone in another role or centre." };
    // An existing parent, or one created by an earlier row of this file (no id until apply).
    const parent = (par || newParents.has(r.parent.email)) ? "reuse" : "create";
    newParents.add(r.parent.email);
    return { ...base, parent, student: stu ? "update" : "create", ...(par && { parentId: par.id }), ...(stu && { studentId: stu.id }) };
  });
}

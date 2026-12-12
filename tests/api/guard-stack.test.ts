// AUD-simplify-6 (M4): one guard stack. Routes guard with lib/rbac (no lib/api-middleware), every permission in the table
// is checked somewhere, and the class routes moved onto rbac allow exactly the roles their old local arrays allowed.
import fs from "node:fs";
import path from "node:path";
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import * as rbac from "@/lib/rbac";
import { errorToResponse } from "@/app/api/finance/_lib/shared";
import { POST as createClass } from "@/app/api/academic/classes/route";
import { PATCH as updateClass } from "@/app/api/academic/classes/[id]/route";
import { POST as addMember, DELETE as removeMember } from "@/app/api/academic/classes/[id]/members/route";
import { GET as listScheduleRules, POST as addScheduleRule } from "@/app/api/academic/classes/[id]/schedule/route";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    center: { findUnique: vi.fn().mockResolvedValue(null) },
    classCohort: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn() },
    user: { findUnique: vi.fn().mockResolvedValue(null) },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn(), auditDelete: vi.fn() }));

const ROOT = path.resolve(__dirname, "../..");
const ALL_ROLES = Object.values(Role);

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" ? [] : sourceFiles(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

describe("one guard stack", () => {
  it("lib/api-middleware and lib/api-utils are gone and nothing imports them", () => {
    expect(fs.existsSync(path.join(ROOT, "lib/api-middleware.ts"))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, "lib/api-utils.ts"))).toBe(false);
    const importers = [...sourceFiles(path.join(ROOT, "app")), ...sourceFiles(path.join(ROOT, "lib"))]
      .filter((f) => /@\/lib\/api-(middleware|utils)/.test(fs.readFileSync(f, "utf8")));
    expect(importers).toEqual([]);
  });

  it("the rbac helpers nobody called are gone", () => {
    for (const name of ["requirePermission", "requireRole", "requireAnyRole", "hasAllPermissions", "canAccessCrossCenter"]) {
      expect(name in rbac, name).toBe(false);
    }
  });

  it("every permission in the table is checked somewhere (no key that only looks like policy)", () => {
    const code = [...sourceFiles(path.join(ROOT, "app")), ...sourceFiles(path.join(ROOT, "lib")), ...sourceFiles(path.join(ROOT, "components"))]
      .filter((f) => !f.endsWith(path.join("lib", "rbac.ts")))
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n");
    const unchecked = Object.keys(rbac.Permissions).filter((k) => !new RegExp(`Permissions\\.${k}\\b`).test(code));
    expect(unchecked).toEqual([]);
  });

  it("the class permissions hold the roles the class routes allowed before (create: stricter, supervisor out)", () => {
    expect(rbac.rolesWith(rbac.Permissions.CLASS_CREATE).sort()).toEqual(["CENTER_ADMIN", "SUPER_ADMIN"]);
    expect(rbac.rolesWith(rbac.Permissions.CLASS_UPDATE).sort()).toEqual(["CENTER_ADMIN", "SUPER_ADMIN"]);
    expect(rbac.rolesWith(rbac.Permissions.CLASS_MANAGE_MEMBERS).sort()).toEqual(["CENTER_ADMIN", "SUPER_ADMIN"]);
  });
});

describe("class routes on rbac: same roles as the old local arrays, or stricter", () => {
  const params = { params: Promise.resolve({ id: "class-1" }) };
  const json = (method: string, url: string) =>
    new NextRequest(url, { method, body: JSON.stringify({}), headers: { "content-type": "application/json" } });
  const cases: { name: string; allowed: Role[]; call: () => Promise<Response> }[] = [
    // Stricter than before: a supervisor could create a class through the API but the only screen was the admins'.
    { name: "POST /api/academic/classes", allowed: ["CENTER_ADMIN", "SUPER_ADMIN"],
      call: () => createClass(json("POST", "http://localhost/api/academic/classes")) },
    { name: "PATCH /api/academic/classes/[id]", allowed: ["CENTER_ADMIN", "SUPER_ADMIN"],
      call: () => updateClass(json("PATCH", "http://localhost/api/academic/classes/class-1"), params) },
    { name: "POST /api/academic/classes/[id]/members", allowed: ["CENTER_ADMIN", "SUPER_ADMIN"],
      call: () => addMember(json("POST", "http://localhost/api/academic/classes/class-1/members"), params) },
    { name: "DELETE /api/academic/classes/[id]/members", allowed: ["CENTER_ADMIN", "SUPER_ADMIN"],
      call: () => removeMember(new NextRequest("http://localhost/api/academic/classes/class-1/members?studentId=s1", { method: "DELETE" }), params) },
    { name: "POST /api/academic/classes/[id]/schedule", allowed: ["CENTER_ADMIN", "SUPER_ADMIN"],
      call: () => addScheduleRule(json("POST", "http://localhost/api/academic/classes/class-1/schedule"), params) },
  ];

  for (const c of cases) {
    for (const role of ALL_ROLES) {
      const ok = c.allowed.includes(role);
      it(`${c.name}: ${role} ${ok ? "passes the guard" : "→ 403"}`, async () => {
        (auth as Mock).mockResolvedValue({ user: { id: "u1", name: "U", role, centerId: "c1" } });
        const res = await c.call();
        if (ok) expect(res.status).not.toBe(403);
        else expect(res.status).toBe(403);
      });
    }
    it(`${c.name}: signed out → 401`, async () => {
      (auth as Mock).mockResolvedValue(null);
      expect((await c.call()).status).toBe(401);
    });
  }
});

describe("GET /api/academic/classes/[id]/schedule is staff only (review)", () => {
  const params = { params: Promise.resolve({ id: "class-1" }) };
  for (const role of ALL_ROLES) {
    const blocked = role === "STUDENT" || role === "PARENT";
    it(`${role} ${blocked ? "→ 403" : "passes the guard"}`, async () => {
      (auth as Mock).mockResolvedValue({ user: { id: "u1", name: "U", role, centerId: "c1" } });
      const res = await listScheduleRules(new NextRequest("http://localhost/api/academic/classes/class-1/schedule"), params);
      if (blocked) expect(res.status).toBe(403);
      else expect(res.status).toBe(404); // the fake class doesn't exist
    });
  }
});

describe("errorToResponse delegates to tenancyErrorResponse (L4)", () => {
  it("SECURITY_VIOLATION → 403 with the tenancy wording", async () => {
    const res = errorToResponse(new Error("SECURITY_VIOLATION: centreId in body"), "test");
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "centreId cannot be provided in request body" });
  });
  it("FORBIDDEN → 403 Forbidden; UNAUTHORIZED → 401", async () => {
    expect(await errorToResponse(new Error("FORBIDDEN"), "t").json()).toEqual({ error: "Forbidden" });
    expect(errorToResponse(new Error("UNAUTHORIZED"), "t").status).toBe(401);
  });
  it("anything else is still 500 without internals", async () => {
    const res = errorToResponse(new Error("db password is hunter2"), "t");
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Internal server error" });
  });
});

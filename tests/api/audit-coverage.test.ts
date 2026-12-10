// @featuretrace:tutoring-audit — TC-10: every state-changing tutoring route writes an audit entry (lib/audit.ts).
// Layer: test
// Data flow: tests → scan app/api route files → each POST/PUT/PATCH/DELETE module calls an audit helper
// Related: lib/audit.ts
//          tests/api/tutoring-work-record.test.ts
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOTS = ["app/api/academic", "app/api/v1", "app/api/sessions", "app/api/catchups", "app/api/tickets"];

/** Routes that change state but are not audited, and why. Keep this list short. */
const EXEMPT: Record<string, string> = {
  "app/api/sessions/[id]/route.ts": "forwards to app/api/academic/sessions/[sessionId] PUT, which audits",
  "app/api/academic/sessions/presence/route.ts": "student heartbeat every 30 s; recorded in SessionPresenceLog",
  "app/api/v1/exercises/[id]/start/route.ts": "a student's own work; recorded in the append-only work record (ActivityLog)",
  "app/api/v1/exercises/[id]/submit/route.ts": "a student's own work; recorded in the append-only work record (ActivityLog)",
  "app/api/v1/student-lessons/[lessonId]/route.ts": "a student's own online lesson; noted in the append-only work record (ActivityLog)",
  "app/api/v1/exercises/[id]/check/route.ts": "read-only: grades one item of the caller's own attempt and saves nothing",
};

const AUDIT_CALL = /\b(createAuditLog|auditCreate|auditUpdate|auditDelete|auditApprove|auditReject|auditEscalate)\s*\(/;
const WRITE_HANDLER = /export\s+(async\s+)?function\s+(POST|PUT|PATCH|DELETE)\b|export\s*\{[^}]*\b(POST|PUT|PATCH|DELETE)\b[^}]*\}\s*from/;

function routes(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) return routes(p);
    return name === "route.ts" ? [p] : [];
  });
}

/** A route that only re-exports handlers (`export { POST } from "@/app/..."`) is judged by the module it re-exports. */
function handlerSource(file: string): string {
  const src = readFileSync(file, "utf8");
  const target = /export\s*\{[^}]*\}\s*from\s*["']@\/([^"']+)["']/.exec(src)?.[1];
  return target ? handlerSource(`${target}.ts`) : src;
}

const writeRoutes = ROOTS.flatMap(routes).filter((f) => WRITE_HANDLER.test(readFileSync(f, "utf8")));

describe("audit coverage (TC-10)", () => {
  it("finds the tutoring write routes", () => {
    expect(writeRoutes.length).toBeGreaterThan(30);
  });

  it.each(writeRoutes.filter((f) => !(f in EXEMPT)))("%s writes an audit entry", (file) => {
    expect(AUDIT_CALL.test(handlerSource(file))).toBe(true);
  });

  it("every exemption still exists and still has a reason", () => {
    for (const [file, why] of Object.entries(EXEMPT)) {
      expect(writeRoutes).toContain(file);
      expect(why.length).toBeGreaterThan(10);
    }
  });
});

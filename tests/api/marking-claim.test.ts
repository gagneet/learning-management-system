// @featuretrace:assessor-queue — A mark is released at most once, even when two releases race (review on #89).
// Layer: test
// Related: lib/marking/claim.ts
//          lib/marking/load.ts
import { persistMark, type MarkDb } from "@/lib/marking/claim";

type Row = { id: string; status: "DRAFT" | "RELEASED" };

function fakeDb(start: Row | null, opts: { raceOnCreate?: boolean; raceOnUpdate?: boolean } = {}) {
  let row: Row | null = start;
  const db: MarkDb = {
    workMark: {
      findUnique: async () => row,
      create: async ({ data }) => {
        if (opts.raceOnCreate) {
          row = { id: "other", status: "RELEASED" }; // someone else created it first
          throw Object.assign(new Error("Unique constraint"), { code: "P2002" });
        }
        row = { id: "m1", status: data.status };
        return { id: "m1" };
      },
      updateMany: async ({ where, data }) => {
        if (opts.raceOnUpdate) row = { ...(row as Row), status: "RELEASED" }; // released in between
        if (!row || row.status !== where.status) return { count: 0 };
        row = { ...row, status: data.status ?? row.status };
        return { count: 1 };
      },
    },
  };
  return { db, get: () => row };
}

const base = { key: { kind: "PAPER" as const, itemId: "p1" }, data: { feedback: "x" }, create: { centreId: "c1", studentId: "s1" } };

describe("persistMark", () => {
  it("creates a draft, then releases it exactly once", async () => {
    const f = fakeDb(null);
    expect(await persistMark(f.db, { ...base, release: false })).toEqual({ markId: "m1", released: false });
    expect(f.get()?.status).toBe("DRAFT");
    expect(await persistMark(f.db, { ...base, release: true })).toEqual({ markId: "m1", released: true });
    expect(await persistMark(f.db, { ...base, release: true })).toBeNull();
    expect(await persistMark(f.db, { ...base, release: false })).toBeNull(); // no editing a released mark
  });
  it("negative: two releases racing on the same draft — the loser gets null and writes nothing through", async () => {
    const f = fakeDb({ id: "m1", status: "DRAFT" }, { raceOnUpdate: true });
    expect(await persistMark(f.db, { ...base, release: true })).toBeNull();
  });
  it("negative: two first-time releases racing on create — the loser sees the winner's released mark and gets null", async () => {
    const f = fakeDb(null, { raceOnCreate: true });
    expect(await persistMark(f.db, { ...base, release: true })).toBeNull();
  });
});

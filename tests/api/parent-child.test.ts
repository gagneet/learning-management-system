// @featuretrace:child-switcher — The header's child choice only ever selects one of the parent's own children.
// Layer: test
// Related: lib/parent-child.ts
import { selectedChild } from "@/lib/parent-child";

const kids = [{ id: "a", name: "Aarav" }, { id: "b", name: "Mira" }];

describe("selectedChild", () => {
  it("positive: returns the child named by the cookie", () => {
    expect(selectedChild(kids, "b")?.name).toBe("Mira");
  });
  it("negative: ignores a cookie naming someone else's child and falls back to the first", () => {
    expect(selectedChild(kids, "zzz")?.id).toBe("a");
    expect(selectedChild(kids, undefined)?.id).toBe("a");
  });
  it("no children → null", () => {
    expect(selectedChild([], "a")).toBeNull();
  });
});

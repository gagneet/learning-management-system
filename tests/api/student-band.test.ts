// @featuretrace:young-band — D4 base band from date of birth (no Year level field yet): young = under 9.
// Layer: test
// Related: lib/student-band.ts, app/dashboard/student/layout.tsx
import { studentBand } from "@/lib/student-band";

const now = new Date("2026-12-01T00:00:00Z");
const born = (y: number, mo: number, d: number) => new Date(Date.UTC(y, mo - 1, d));

describe("studentBand", () => {
  it("negative: no date of birth → standard band (never guess young)", () => {
    expect(studentBand(null, now, "Australia/Sydney")).toBe("standard");
    expect(studentBand(undefined, now, "Australia/Sydney")).toBe("standard");
  });
  it("negative: a future or invalid date → standard", () => {
    expect(studentBand(born(2030, 1, 1), now, "Australia/Sydney")).toBe("standard");
    expect(studentBand(new Date("nope"), now, "Australia/Sydney")).toBe("standard");
  });
  it("positive: 5–8 year olds are young", () => {
    expect(studentBand(born(2021, 6, 1), now, "Australia/Sydney")).toBe("young"); // 5
    expect(studentBand(born(2018, 6, 1), now, "Australia/Sydney")).toBe("young"); // 8
  });
  it("positive: 9+ is standard", () => {
    expect(studentBand(born(2014, 1, 1), now, "Australia/Sydney")).toBe("standard"); // 12
  });
  it("edge: turns 9 today → standard; the day before → young", () => {
    expect(studentBand(born(2017, 12, 1), now, "Australia/Sydney")).toBe("standard");
    expect(studentBand(born(2017, 12, 2), now, "Australia/Sydney")).toBe("young");
  });
});

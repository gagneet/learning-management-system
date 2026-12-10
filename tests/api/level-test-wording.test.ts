// @featuretrace:student-pages — OPS-9: students read the TERMS name (Level Test), never "promotion test".
// Layer: test
// Data flow: student-facing source files → text check; promotionText → wording (global)
// Related: lib/curriculum/terms.ts, lib/student-pages.ts, lib/student-home.ts
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { TERMS } from "@/lib/curriculum/terms";
import { promotionText } from "@/lib/student-pages";

const STUDENT_FILES = [
  "lib/student-pages.ts", "lib/student-home.ts", "lib/student-home-data.ts", "lib/student-awards.ts",
  ...["components/student-home", "components/student-pages"].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f)).map((f) => join(d, f))),
];
const code = (file: string) =>
  readFileSync(file, "utf8").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");

describe("OPS-9: Level Test on student screens", () => {
  it("no student-facing string says 'promotion test'", () => {
    for (const f of STUDENT_FILES) expect(code(f), f).not.toMatch(/promotion test/i);
  });
  it("promotionText names the Level Test while it waits for marking", () => {
    expect(promotionText({ promotionNext: true, nextText: "x" }, "PENDING")).toBe(`${TERMS.levelTest} done · waiting for marking`);
    // negative: other outcomes keep the level's own next step
    expect(promotionText({ promotionNext: false, nextText: "3 lessons" }, null)).toBe("3 lessons");
  });
});

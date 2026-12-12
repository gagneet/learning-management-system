// @featuretrace:notifications — NOT-8: empty areas say "No X yet." in text-ink-2, with no blame and no jargon.
// Layer: test
// Data flow: tests → static scan of app/, components/ (global)
// Related: components/list/EmptyState.tsx
//          tasks/archive/notifications/NOT-8-empty-states.md
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(name) ? [p] : [];
  });
}
const all = ["app", "components"].flatMap(files).map((f) => ({ f, src: readFileSync(f, "utf8") }));

describe("negative", () => {
  it("no \"Oops\" or \"Sorry, no\" anywhere", () => {
    expect(all.filter(({ src }) => /\bOops\b|Sorry, no/i.test(src)).map(({ f }) => f)).toEqual([]);
  });

  it("no empty-state line in faint grey (text-gray-400/500): use text-ink-2", () => {
    const faint = /className="[^"]*(?<![:\w-])text-gray-[45]00\b[^"]*"[^>]*>\s*(\{[^}]*?)?"?No [^<"]*(yet|found)/;
    expect(all.filter(({ src }) => faint.test(src)).map(({ f }) => f)).toEqual([]);
  });

  it("no empty state tells a tutor to use an API", () => {
    expect(all.filter(({ src }) => /Use the [a-z ]*API\b/i.test(src)).map(({ f }) => f)).toEqual([]);
  });
});

describe("positive", () => {
  it("the class roster's empty line names the next step", () => {
    const src = all.find(({ f }) => f.endsWith("classes/[id]/edit/StudentManagement.tsx"))?.src ?? "";
    expect(src).toContain("No students in this class yet. Add one from the list above.");
  });
});

// @featuretrace:notifications — NOT-4: one-way actions ask in place (ConfirmButton), never with window.confirm.
// Layer: test
// Data flow: tests → components/ui/ConfirmButton.tsx (confirmStep, initial render) · static scan of app/, components/ (global)
// Related: components/ui/ConfirmButton.tsx
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ConfirmButton, confirmStep } from "@/components/ui/ConfirmButton";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(name) ? [p] : [];
  });
}

describe("negative", () => {
  it("no browser confirm() left in app/ or components/", () => {
    const offenders = ["app", "components"].flatMap(files).filter((f) => /(^|[^\w.])confirm\(|window\.confirm\(/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("the first press asks and does not run the action", () => {
    expect(confirmStep(false, "press")).toEqual({ open: true, fire: false });
  });

  it("the first render shows only the button, not the question", () => {
    const html = renderToStaticMarkup(h(ConfirmButton, { question: "Remove Sam from this class?", confirmLabel: "Yes, remove", onConfirm: () => {} }, "Remove"));
    expect(html).toContain(">Remove</button>");
    expect(html).not.toContain("Remove Sam from this class?");
    expect(html).not.toContain("Yes, remove");
  });
});

describe("positive", () => {
  it("the second press (Yes) runs the action once and closes", () => {
    expect(confirmStep(true, "confirm")).toEqual({ open: false, fire: true });
  });
});

describe("edge", () => {
  it("Keep and Escape close without running the action", () => {
    expect(confirmStep(true, "cancel")).toEqual({ open: false, fire: false });
  });

  it("a stray confirm while closed does nothing", () => {
    expect(confirmStep(false, "confirm")).toEqual({ open: false, fire: false });
  });
});

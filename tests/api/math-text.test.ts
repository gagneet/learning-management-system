// Lesson-plan maths: text with $…$, \(…\), $$…$$ and \[…\] formulas, rendered with KaTeX.
import { splitMath, renderMath } from "@/lib/math";

describe("splitMath", () => {
  it("separates text from inline and display formulas, with the same delimiters MathJax used", () => {
    expect(splitMath("Area is $a^2$ and \\(b\\).\n$$x=1$$ then \\[y=2\\]")).toEqual([
      { kind: "text", value: "Area is " },
      { kind: "math", value: "a^2", display: false },
      { kind: "text", value: " and " },
      { kind: "math", value: "b", display: false },
      { kind: "text", value: ".\n" },
      { kind: "math", value: "x=1", display: true },
      { kind: "text", value: " then " },
      { kind: "math", value: "y=2", display: true },
    ]);
  });

  it("leaves plain text and an escaped dollar alone", () => {
    expect(splitMath("No maths here")).toEqual([{ kind: "text", value: "No maths here" }]);
    expect(splitMath("It costs \\$5")).toEqual([{ kind: "text", value: "It costs \\$5" }]);
  });
});

describe("renderMath", () => {
  it("renders KaTeX markup", () => {
    expect(renderMath("\\frac{1}{2}", false)).toContain('class="katex"');
  });

  it("shows a bad formula as an error instead of throwing", () => {
    expect(() => renderMath("\\frac{1}{", false)).not.toThrow();
  });

  it("never turns a formula into a link or script (trust is off)", () => {
    const html = renderMath("\\href{javascript:alert(1)}{x}", false);
    expect(html).not.toContain("javascript:");
  });
});

// Lesson-plan maths: split text into plain parts and $…$ / \(…\) / $$…$$ / \[…\] formulas, render with KaTeX.
// Used by components/lesson-plans/MathText.tsx. Tests: tests/api/math-text.test.ts
import katex from "katex";

export type MathPart = { kind: "text"; value: string } | { kind: "math"; value: string; display: boolean };

// Display delimiters first so $$ isn't read as two empty inline formulas; an escaped \$ is never a delimiter.
const FORMULA = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$([^$\n]+?)(?<!\\)\$/g;

export function splitMath(content: string): MathPart[] {
  const parts: MathPart[] = [];
  let last = 0;
  for (const m of content.matchAll(FORMULA)) {
    if (m.index > last) parts.push({ kind: "text", value: content.slice(last, m.index) });
    const [, dd, bracket, paren, dollar] = m;
    parts.push({ kind: "math", value: (dd ?? bracket ?? paren ?? dollar).trim(), display: dd !== undefined || bracket !== undefined });
    last = m.index + m[0].length;
  }
  if (last < content.length) parts.push({ kind: "text", value: content.slice(last) });
  return parts;
}

/** KaTeX HTML for one formula. Bad TeX shows as a red error rather than throwing; `trust` stays off (no links/scripts). */
export function renderMath(tex: string, display: boolean): string {
  return katex.renderToString(tex, { displayMode: display, throwOnError: false, trust: false, output: "html" });
}

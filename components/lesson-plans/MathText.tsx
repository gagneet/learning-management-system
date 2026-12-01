// Lesson-plan text with formulas ($…$, \(…\), $$…$$, \[…\]) rendered by KaTeX — bundled, no CDN, no typesetting flash.
import "katex/dist/katex.min.css";
import { renderMath, splitMath } from "@/lib/math";

interface MathTextProps {
  content: string;
  className?: string;
}

export default function MathText({ content, className = "" }: MathTextProps) {
  return (
    <div className={`whitespace-pre-wrap leading-7 ${className}`.trim()}>
      {splitMath(content).map((part, i) =>
        part.kind === "text" ? (
          part.value
        ) : (
          // KaTeX escapes the TeX it is given and `trust` is off, so its output is safe markup.
          <span key={i} className={part.display ? "my-2 block overflow-x-auto" : undefined} dangerouslySetInnerHTML={{ __html: renderMath(part.value, part.display) }} />
        ),
      )}
    </div>
  );
}

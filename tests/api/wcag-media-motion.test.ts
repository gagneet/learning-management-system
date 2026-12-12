// @featuretrace:marketing-site — AUD-wcag-6: explainer transcripts (1.2.3/1.2.5), Pip's finite flutter (2.2.2),
// a done FormMessage that stays mounted (4.1.3), read-aloud buttons without aria-pressed (4.1.2).
// Layer: test
// Data flow: tests → components/marketing/ExplainerVideos.tsx · app/globals.css · components/ui/Banner.tsx · ReadAloud buttons (global)
// Related: tasks/archive/audit/AUD-wcag-6.md, media/explainers/*/compositions/captions.html
import { readFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ExplainerVideos, explainerVideos, TRANSCRIPTS } from "@/components/marketing/ExplainerVideos";
import { FormMessage } from "@/components/ui/Banner";
import { InviteButton, ResetButton, ImportForm } from "@/app/admin/users/PeopleForms";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

const read = (p: string) => readFileSync(p, "utf8");
const BOTH = { EXPLAINER_CHILDREN_URL: "/v/kids.mp4", EXPLAINER_PARENTS_URL: "/v/parents.mp4" };
const decode = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

describe("explainer transcripts (M9)", () => {
  it("neg: every video has its own transcript <details> right after its figure", () => {
    const html = renderToStaticMarkup(h(ExplainerVideos, { videos: explainerVideos(BOTH) }));
    const figures = html.split("<figure").slice(1);
    expect(figures).toHaveLength(2);
    for (const f of figures) {
      expect(f).toMatch(/<video/);
      // Each fragment runs only to the next "<figure", so this is this video's own transcript.
      expect(f).toMatch(/<\/figure><details[^>]*><summary[^>]*>Read what the film shows/);
    }
  });

  it("pos: each transcript carries every burned-in caption from the film's source", () => {
    for (const key of ["CHILDREN", "PARENTS"] as const) {
      const src = read(`media/explainers/${key.toLowerCase()}/compositions/captions.html`);
      const captions = [...src.matchAll(/<span class="box">([\s\S]*?)<\/span><\/div>/g)].map((m) => decode(m[1]));
      expect(captions.length).toBeGreaterThan(10);
      const said = TRANSCRIPTS[key].map((l) => l.words ?? "");
      for (const c of captions) expect(said, `${key}: ${c}`).toContain(c);
    }
  });

  it("edge: the end card's title and line are in the transcript, and times run in order", () => {
    for (const key of ["CHILDREN", "PARENTS"] as const) {
      const end = read(`media/explainers/${key.toLowerCase()}/compositions/endcard.html`);
      const match = end.match(/id="end-line">([^<]+)</);
      expect(match, `${key}: endcard.html has no id="end-line"`).not.toBeNull();
      const line = decode(match![1]);
      expect(TRANSCRIPTS[key].some((l) => l.words?.includes(line) || l.shows.includes(line))).toBe(true);
      const secs = TRANSCRIPTS[key].map((l) => l.at);
      expect([...secs].sort((a, b) => a - b)).toEqual(secs);
    }
  });
});

describe("Pip's flutter (Low 7)", () => {
  const css = read("app/globals.css");
  const rules = css.match(/\.pip-flutter[^{]*\{[^}]*\}/g) ?? [];

  it("neg: no Pip animation runs forever", () => {
    expect(rules.length).toBe(2);
    for (const r of rules) expect(r).not.toMatch(/infinite/);
  });

  it("pos: each runs 5 seconds or less in all (no pause control needed under 2.2.2)", () => {
    for (const r of rules) {
      const m = r.match(/animation:\s*[\w-]+\s+([\d.]+)s\s+[\w-]+\s+(\d+)/);
      expect(m, r).not.toBeNull();
      expect(Number(m![1]) * Number(m![2])).toBeLessThanOrEqual(5);
    }
  });

  it("edge: still off under reduced motion", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.pip-flutter/);
  });
});

describe("done FormMessage (Low 8)", () => {
  it("edge: renders an empty status node before there is a message, so the text lands in a live region", () => {
    const empty = renderToStaticMarkup(h(FormMessage, { tone: "done" }, null));
    expect(empty).toMatch(/^<p role="status"[^>]*><\/p>$/);
    const done = renderToStaticMarkup(h(FormMessage, { tone: "done" }, "Saved."));
    expect(done).toMatch(/^<p role="status"[^>]*>Saved\.<\/p>$/);
  });

  it("neg: an empty error still renders nothing", () => {
    expect(renderToStaticMarkup(h(FormMessage, null, null))).toBe("");
  });

  it("pos: callers keep it mounted rather than wrapping it in a condition", () => {
    expect(read("components/tutoring/TutorConsole.tsx")).not.toMatch(/&&\s*\(\s*<FormMessage tone="done"/);
    expect(read("app/forgot-password/ForgotForm.tsx")).not.toMatch(/if \(sent\) return <FormMessage/);
  });
});

describe("read-aloud buttons (Low 9)", () => {
  const young = read("components/student-home/ReadAloudButton.tsx");
  const player = read("components/exercises/player/ReadAloudButton.tsx");

  it("neg: no aria-pressed while the name also changes", () => {
    expect(young).not.toMatch(/aria-pressed=/);
    expect(player).not.toMatch(/aria-pressed=/);
  });

  it("edge: the young button stops speech when it unmounts", () => {
    expect(young).toMatch(/useEffect\(\s*\(\)\s*=>\s*\(\)\s*=>\s*\{?\s*if \(hasSpeech\(\)\) window\.speechSynthesis\.cancel\(\)/);
  });
});

// AUD-wcag-7: an invitation's outcome used to mount with its text already in its own role="status" (not reliably read).
describe("invitation outcome is announced (4.1.3)", () => {
  it("neg: before anything is sent, the invite and reset buttons already have an empty status region", () => {
    for (const el of [h(InviteButton, { personId: "p1", name: "Ann", again: false, passwordSet: false }), h(ResetButton, { personId: "p1", name: "Ann" })]) {
      expect(renderToStaticMarkup(el)).toMatch(/<div role="status"[^>]*><\/div>/);
    }
  });
  it("pos: the empty region takes no space (no gap under the button) and is not display:none", () => {
    const html = renderToStaticMarkup(h(ResetButton, { personId: "p1", name: "Ann" }));
    expect(html).toContain('<div role="status" class="absolute h-0 w-0 overflow-hidden"></div>');
  });
  it("pos: the import form's invitation results have a status region mounted from the start", () => {
    expect(renderToStaticMarkup(h(ImportForm))).toMatch(/<div role="status"[^>]*><\/div>/);
  });
  it("edge: the outcome itself sets no live role, so nothing is announced twice", () => {
    const src = read("app/admin/users/PeopleForms.tsx");
    const outcome = src.slice(src.indexOf("function InviteOutcome"), src.indexOf("function OutcomeRegion"));
    expect(outcome).not.toMatch(/role=|FormMessage/);
    // The region stays mounted and only its content changes: every use of the outcome sits inside one.
    const uses = src.match(/<InviteOutcome /g) ?? [];
    expect(uses).toHaveLength(3);
    expect(src.match(/<OutcomeRegion>\{(result && |invites\.map\(\(r\) => )<InviteOutcome /g) ?? []).toHaveLength(3);
  });
});

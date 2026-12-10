// @featuretrace:user-guides — GD-2: the role guides in docs/user-guides/roles/ as in-app pages; which guide each role's Help opens.
// Layer: domain
// Data flow: Markdown text → parseMarkdown → blocks (pure; no HTML is ever passed through) → GuideMarkdown (global)
// Related: components/guides/GuideMarkdown.tsx
//          app/docs/[role]/page.tsx
//          components/shell/AccountMenu.tsx
// Tests: tests/api/user-guides.test.ts

/** The guides served at /docs/<slug>; each is docs/user-guides/roles/<slug>.md. */
export const GUIDES = [
  { slug: "student", title: "Student guide", role: "STUDENT" },
  { slug: "parent", title: "Parent guide", role: "PARENT" },
  { slug: "tutor", title: "Tutor guide", role: "TEACHER" },
  { slug: "assessor", title: "Assessor guide", role: "ASSESSOR" },
  { slug: "supervisor", title: "Supervisor guide", role: "CENTER_SUPERVISOR" },
  { slug: "centre-admin", title: "Centre admin guide", role: "CENTER_ADMIN" },
  { slug: "finance-admin", title: "Finance admin guide", role: "FINANCE_ADMIN" },
  { slug: "super-admin", title: "Super admin guide", role: "SUPER_ADMIN" },
  { slug: "student-tour", title: "Student tour", role: null },
  { slug: "parent-tour", title: "Parent tour", role: null },
] as const;

export type GuideSlug = (typeof GUIDES)[number]["slug"];

export const isGuideSlug = (s: string): s is GuideSlug => GUIDES.some((g) => g.slug === s);

/** The Help link in the account menu: the signed-in role's guide (the guide list for an unknown role). */
export const guideHref = (role: string): string => {
  const g = GUIDES.find((x) => x.role === role);
  return g ? `/docs/${g.slug}` : "/docs";
};

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; children: Inline[] }
  | { kind: "link"; href: string | null; children: Inline[] };
export interface ListItem { text: string; lists: List[] }
export interface List { kind: "list"; ordered: boolean; items: ListItem[] }
export type Block =
  | { kind: "h"; level: 1 | 2 | 3 | 4; text: string; id: string }
  | { kind: "p"; text: string }
  | { kind: "table"; head: string[]; rows: string[][] }
  | List;

/** "Getting your invitation" → "getting-your-invitation" (Markdown and formatting stripped). */
export const headingId = (text: string): string =>
  plain(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const plain = (text: string): string => text.replace(/\*\*|`/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");

/** A guide link inside the app: `parent.md#x` → `/docs/parent#x`, http(s) as is; anything else (repo paths, javascript:) is not a link. */
export function guideLink(href: string): string | null {
  if (/^https?:\/\//i.test(href)) return href;
  if (href.startsWith("#")) return href;
  const m = href.match(/^([a-z-]+)\.md(#[\w-]+)?$/);
  return m && isGuideSlug(m[1]) ? `/docs/${m[1]}${m[2] ?? ""}` : null;
}

/** Bold, inline code and links. Everything else is text (React escapes it, so raw HTML shows as written). */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ kind: "strong", children: parseInline(m[1]) });
    else if (m[2] !== undefined) out.push({ kind: "code", text: m[2] });
    else out.push({ kind: "link", href: guideLink(m[4]), children: parseInline(m[3]) });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

const LIST_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/**
 * The Markdown the guides use: headings, paragraphs, (nested) lists, tables, bold, code and links.
 * ponytail: a subset parser, not CommonMark; a guide that needs more (quotes, code blocks, images) adds it here.
 */
export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (!line.trim()) {
      i++;
    } else if (heading) {
      const text = heading[2].trim();
      blocks.push({ kind: "h", level: heading[1].length as 1 | 2 | 3 | 4, text, id: headingId(text) });
      i++;
    } else if (line.trimStart().startsWith("|")) {
      const rows: string[][] = [];
      for (; i < lines.length && lines[i].trimStart().startsWith("|"); i++) rows.push(cells(lines[i]));
      const body = rows.slice(1).filter((r) => !r.every((c) => /^:?-+:?$/.test(c)));
      blocks.push({ kind: "table", head: rows[0], rows: body });
    } else if (LIST_ITEM.test(line)) {
      // Indentation decides nesting; an indented line without a marker continues the last item.
      const stack: { indent: number; list: List }[] = [];
      let root: List | null = null;
      let lastItem: ListItem | null = null;
      for (; i < lines.length; i++) {
        const l = lines[i];
        if (!l.trim()) {
          const next = lines.slice(i + 1).find((x) => x.trim());
          if (next && (/^\s/.test(next) || (LIST_ITEM.test(next) && root && /^\d+\./.test(next.trim()) === root.ordered))) continue;
          break;
        }
        const m = l.match(LIST_ITEM);
        if (!m) {
          if (!/^\s/.test(l) || !lastItem) break;
          lastItem.text += ` ${l.trim()}`;
          continue;
        }
        const indent = m[1].length;
        const ordered = /\d/.test(m[2]);
        while (stack.length && stack[stack.length - 1].indent > indent) stack.pop();
        const top = stack[stack.length - 1];
        lastItem = { text: m[3].trim(), lists: [] };
        if (top && top.indent === indent) {
          top.list.items.push(lastItem);
        } else {
          const list: List = { kind: "list", ordered, items: [lastItem] };
          if (top) top.list.items[top.list.items.length - 1].lists.push(list);
          else root = list;
          stack.push({ indent, list });
        }
      }
      if (root) blocks.push(root);
    } else {
      const para: string[] = [];
      for (; i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\s*\|)/.test(lines[i]) && !LIST_ITEM.test(lines[i]); i++) para.push(lines[i].trim());
      blocks.push({ kind: "p", text: para.join(" ") });
    }
  }
  return blocks;
}

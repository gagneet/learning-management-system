// @featuretrace:page-templates — Templates A–H render one landmark main, one h1, and the semantics their pages rely on.
// Layer: test
// Related: components/templates/*
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnalyticsPage, DataTable, DocPage, FormPage, FormSection, ListPage, PageBody, QueueLayout, RecordHeader, SaveBar, StepHeader, TH } from "@/components/templates";

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

describe("page templates", () => {
  it("PageBody: one main#main-content with the audience padding and width", () => {
    const html = renderToStaticMarkup(h(PageBody, { audience: "young", width: "form" }, "x"));
    expect(count(html, /<main\b/g)).toBe(1);
    expect(html).toContain('id="main-content"');
    expect(html).toContain("sm:px-12");
    expect(html).toContain("max-w-[640px]");
  });
  it("ListPage (B): one h1, toolbar, rows, pager", () => {
    const html = renderToStaticMarkup(h(ListPage, { title: "My Students", toolbar: h("form", null, "t"), pager: h("nav", null, "p") }, h("ul", null)));
    expect(count(html, /<h1\b/g)).toBe(1);
    expect(html).toMatch(/<form>t<\/form>[\s\S]*<ul><\/ul>[\s\S]*<nav>p<\/nav>/);
  });
  it("DataTable: a real table with a caption and mono headers", () => {
    const html = renderToStaticMarkup(h(DataTable, { caption: "Students" }, h("thead", null, h("tr", null, h("th", { className: TH, scope: "col" }, "Name")))));
    expect(html).toContain("<caption");
    expect(html).toContain("font-mono");
  });
  it("RecordHeader (C): the record's name is the h1, with initials", () => {
    const html = renderToStaticMarkup(h(RecordHeader, { name: "Ava Smith", meta: "Year 5", crumb: false }));
    expect(html).toMatch(/<h1[^>]*>Ava Smith<\/h1>/);
    expect(html).toContain(">AS<");
  });
  it("QueueLayout (D): list, selected item and actions are labelled regions", () => {
    const html = renderToStaticMarkup(h(QueueLayout, { header: h("h1", null, "Help Requests"), list: "l", preview: "p", panel: "a" }));
    for (const l of ["Queue", "Selected item", "Actions"]) expect(html).toContain(`aria-label="${l}"`);
  });
  it("FormPage (F): 640 px column, fieldsets with legends, a save bar status, wizard steps", () => {
    const html = renderToStaticMarkup(
      h(FormPage, { title: "New Class", steps: h(StepHeader, { steps: ["Evidence", "Decision", "Notify"], current: 1 }) },
        h(FormSection, { title: "Group size" }, h("input")), h(SaveBar, { status: "Saved" }, h("button", null, "Save"))),
    );
    expect(html).toContain("max-w-[640px]");
    expect(html).toMatch(/<legend[^>]*>Group size<\/legend>/);
    // WF-13: one name, heard once: the legend is the visible title (no hidden copy beside a second, visible one)
    expect(html.match(/Group size/g)).toHaveLength(1);
    expect(html.slice(html.indexOf("<fieldset"), html.indexOf("</fieldset>"))).not.toContain("sr-only");
    expect(html).toContain('aria-current="step"');
    expect(html).toContain("(done)");
    expect(html).toMatch(/role="status"[^>]*>Saved/);
  });
  it("FormSection's description is linked to the fieldset and not hidden from screen readers", () => {
    const html = renderToStaticMarkup(h(FormSection, { title: "Students", description: "3 enrolled." }, h("input")));
    expect(html.match(/Students/g)).toHaveLength(1);
    expect(html).toMatch(/<fieldset[^>]*aria-describedby="students-desc"/);
    expect(html).toMatch(/<p id="students-desc"[^>]*>3 enrolled\.<\/p>/);
    expect(html).not.toContain("aria-hidden");
  });
  it("AnalyticsPage (G): KPI strip as a description list", () => {
    const html = renderToStaticMarkup(h(AnalyticsPage, { title: "Assessment KPIs", kpis: [{ label: "Attendance", value: "92%", delta: "+2 % vs last term", trend: "good" }] }));
    expect(html).toMatch(/<dt[^>]*>Attendance<\/dt><dd[^>]*>92%<\/dd>/);
  });
  it("DocPage (H): printable article, contents nav when long", () => {
    const html = renderToStaticMarkup(h(DocPage, { title: "Privacy policy", contents: [{ id: "a", label: "What we collect" }] }, h("h2", { id: "a" }, "What we collect")));
    expect(html).toContain('aria-label="Contents"');
    expect(html).toContain('href="#a"');
    expect(count(html, /<h1\b/g)).toBe(1);
  });
});

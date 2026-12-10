// @featuretrace:centre-time — WF-1: screens that took the centre's zone as a prop show the centre's calendar day and clock.
// Layer: test
// Data flow: tests → CatchUpDetail · AttemptReview · PaperMarkForm · ConsentSettings (renderToStaticMarkup) (centre-scoped)
// Related: components/catchups/CatchUpDetail.tsx
//          components/exercises/AttemptReview.tsx
//          components/tutoring/PaperMarkForm.tsx
//          components/tutoring/ConsentSettings.tsx
//          tasks/archive/workflow/WF-1-centre-time-everywhere.md
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CatchUpDetail from "@/components/catchups/CatchUpDetail";
import AttemptReview from "@/components/exercises/AttemptReview";
import PaperMarkForm from "@/components/tutoring/PaperMarkForm";
import ConsentSettings from "@/components/tutoring/ConsentSettings";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

// 13:30 UTC on Tue 17 Nov is 00:30 on Wed 18 Nov in Sydney (UTC+11): a UTC server, or a device in India, shows the 17th.
const AT = new Date("2026-11-17T13:30:00Z");
const norm = (html: string) => html.replace(/ | /g, " ").toLowerCase();

describe("centre time on screens that take the zone as a prop", () => {
  it("catch-up detail: missed, due and follow-up on the centre's clock", () => {
    const html = norm(renderToStaticMarkup(createElement(CatchUpDetail, {
      sessionTitle: "Maths", missedAt: AT, status: "PENDING", dueDate: AT, slaDueAt: AT, completedAt: null, notes: null, resources: null,
      timeZone: "Australia/Sydney",
    })));
    expect(html).toContain("18 nov 2026, 12:30 am");
    expect(html).not.toContain("17 nov");
  });

  it("attempt review: the hand-in time", () => {
    const html = norm(renderToStaticMarkup(createElement(AttemptReview, {
      attempts: [{ id: "a1", exerciseTitle: "Fractions", score: 3, maxScore: 5, submittedAt: AT.toISOString(), review: [] }],
      emptyText: "none", timeZone: "Australia/Sydney",
    })));
    expect(html).toContain("18 nov 2026, 12:30 am");
  });

  it("paper mark form: the upload time", () => {
    const html = norm(renderToStaticMarkup(createElement(PaperMarkForm, {
      paper: { id: "p1", mimeType: "image/png", createdAt: AT.toISOString(), score: null, maxScore: null, feedback: null, itemTitle: "Worksheet" },
      timeZone: "Australia/Sydney",
    })));
    expect(html).toContain("uploaded 18 nov 2026, 12:30 am");
  });

  it("consent settings: 'since' is the centre's calendar day", () => {
    const html = renderToStaticMarkup(createElement(ConsentSettings, {
      students: [{ id: "s1", name: "Ava", consents: { RECORDING: true, WORK_PHOTOS: false }, since: { RECORDING: AT.toISOString() } }],
      timeZone: "Australia/Sydney",
    }));
    expect(html).toContain("since 18 Nov 2026");
  });

  it("edge: the same instant in a UTC centre stays on the 17th", () => {
    const html = renderToStaticMarkup(createElement(ConsentSettings, {
      students: [{ id: "s1", name: "Ava", consents: { RECORDING: true, WORK_PHOTOS: false }, since: { RECORDING: AT.toISOString() } }],
      timeZone: "UTC",
    }));
    expect(html).toContain("since 17 Nov 2026");
  });
});

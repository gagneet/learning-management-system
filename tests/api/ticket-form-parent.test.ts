// @featuretrace:tickets — WF-14: a parent's general ticket form offers only parent-facing types (Question, Complaint); staff keep all.
// Layer: test
// Data flow: tests → components/tickets/TicketCreateForm.tsx (opened via a useState shim, renderToStaticMarkup) (global)
// Related: components/tickets/TicketCreateForm.tsx
//          components/tickets/ticketUi.ts (PARENT_TICKET_TYPES)
import { createElement } from "react";
import type * as ReactModule from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TicketCreateForm from "@/components/tickets/TicketCreateForm";

const h = vi.hoisted(() => ({ first: true }));
vi.mock("react", async (orig) => {
  const react = (await orig()) as typeof ReactModule;
  return {
    ...react,
    // The form starts closed; open it for the render (its first useState is `open`).
    useState: (init: unknown) => {
      if (h.first && init === false) {
        h.first = false;
        return [true, () => {}];
      }
      return react.useState(init);
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const options = (html: string) => [...html.matchAll(/<option value="([A-Z_]+)"[^>]*>([^<]+)<\/option>/g)].map((m) => `${m[1]}=${m[2]}`);

beforeEach(() => {
  h.first = true;
});

describe("TicketCreateForm types", () => {
  it("parents: Question and Complaint only", () => {
    const html = renderToStaticMarkup(createElement(TicketCreateForm, { parent: true }));
    expect(options(html).filter((o) => /^(GENERAL|IT|INVENTORY|MAINTENANCE|COMPLAINT)=/.test(o))).toEqual(["GENERAL=Question", "COMPLAINT=Complaint"]);
  });
  it("staff: every type", () => {
    const html = renderToStaticMarkup(createElement(TicketCreateForm));
    expect(options(html).filter((o) => /^(GENERAL|IT|INVENTORY|MAINTENANCE|COMPLAINT)=/.test(o))).toHaveLength(5);
  });
});

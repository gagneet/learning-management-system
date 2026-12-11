// @featuretrace:tickets — WF-13 polish: the ticket form's fields have their own labels; the super admin's settings card fits a super
// admin; the public illustration shows the group size a centre starts with.
// Layer: test
// Data flow: tests → TicketCreateForm, dashboardActions (SUPER_ADMIN), HomeContent (renderToStaticMarkup) (global)
// Related: components/tickets/TicketCreateForm.tsx
//          components/dashboard/config/dashboardActions.ts
//          components/marketing/HomeContent.tsx
import { createElement } from "react";
import type * as ReactModule from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TicketCreateForm from "@/components/tickets/TicketCreateForm";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import { HomeContent } from "@/components/marketing/HomeContent";
import { DEFAULT_TUTORING_SETTINGS, EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";

const h = vi.hoisted(() => ({ open: false, first: true }));
vi.mock("react", async (orig) => {
  const react = (await orig()) as typeof ReactModule;
  return {
    ...react,
    // TicketCreateForm starts closed; open it for the render (its first useState is `open`).
    useState: (init: unknown) => {
      if (h.open && h.first && init === false) {
        h.first = false;
        return [true, () => {}];
      }
      return react.useState(init);
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("next-auth/react", () => ({ useSession: () => ({ status: "unauthenticated", data: null }) })); // WEB-9: home rendered signed out
vi.mock("@/components/marketing/MarketingSession", () => ({ MarketingSession: ({ children }: { children: unknown }) => children }));

describe("ticket form (WF-13 / WF-14)", () => {
  it("Subject and Description each have a label tied to the field by id", () => {
    h.open = true;
    h.first = true;
    const html = renderToStaticMarkup(createElement(TicketCreateForm));
    h.open = false;
    for (const [name, word] of [["subject", "Subject"], ["description", "Description"]] as const) {
      const id = html.match(new RegExp(`name="${name}"[^>]*id="([^"]+)"|id="([^"]+)"[^>]*name="${name}"`));
      expect(id).not.toBeNull();
      const fieldId = id![1] ?? id![2];
      expect(html).toMatch(new RegExp(`<label[^>]*for="${fieldId}"[^>]*>${word}</label>`));
    }
  });
});

describe("super admin Home (WF-13)", () => {
  it("the settings card does not speak of \"your centre\"", () => {
    const card = getActionCardsForRole("SUPER_ADMIN").find((c) => c.href === "/admin/settings");
    expect(card).toBeDefined();
    expect(`${card!.title} ${card!.description}`).not.toMatch(/your centre/i);
    expect(card!.description).toMatch(/organisation|all centres/i);
  });
  it("negative: a centre admin's card still says it is their centre's", () => {
    const card = getActionCardsForRole("CENTER_ADMIN").find((c) => c.href === "/admin/settings");
    expect(card?.title).toBe("Centre Settings");
  });
});

describe("public home (WF-13)", () => {
  // WEB-4 replaced the seat illustration; the group-size answer still comes from the product's own number.
  it("the group-size answer uses the product's warning threshold, not a hard-coded number", () => {
    const html = renderToStaticMarkup(createElement(HomeContent));
    expect(html).toContain(`goes above ${EFFECTIVE_GROUP_SIZE} students`);
    expect(DEFAULT_TUTORING_SETTINGS.defaultGroupSize).toBeLessThanOrEqual(EFFECTIVE_GROUP_SIZE);
  });
});

// @featuretrace:todays-sessions — WF-5: ResolveSession, a session that was never started. "It ran" → PUT COMPLETED (→ register),
// "It did not run" asks twice before PUT CANCELLED; a failed save shows why. Hooks are driven by hand: no DOM in these tests.
// Layer: test
// Data flow: tests → components/tutoring/ResolveSession.tsx (useState shim, fetch stub) → PUT /api/academic/sessions/[id] (centre-scoped)
// Related: components/tutoring/ResolveSession.tsx
//          lib/tutoring/run-sheet.ts (neverStarted)
import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import type * as ReactModule from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ResolveSession from "@/components/tutoring/ResolveSession";

const h = vi.hoisted(() => ({ state: [] as unknown[], i: 0, push: vi.fn(), refresh: vi.fn() }));
vi.mock("react", async (orig) => {
  const react = (await orig()) as typeof ReactModule;
  return {
    ...react,
    useState: (init: unknown) => {
      const k = h.i++;
      if (!(k in h.state)) h.state[k] = init;
      return [h.state[k], (v: unknown) => { h.state[k] = v; }];
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push, refresh: h.refresh }) }));

type Props = { sessionId: string; title: string; registerHref?: string };
const PROPS: Props = { sessionId: "sess1", title: "Tuesday Maths", registerHref: "/dashboard/tutor/attendance/sess1" };

/** Calls the component like React would (hooks in order) and returns its element tree. */
function render(props: Props = PROPS): ReactElement {
  h.i = 0;
  return (ResolveSession as (p: Props) => ReactElement)(props);
}
function text(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return text(node.props.children);
  return "";
}
function buttons(node: ReactNode, out: ReactElement<{ onClick: () => unknown; children: ReactNode; "aria-label"?: string }>[] = []) {
  if (Array.isArray(node)) node.forEach((n) => buttons(n, out));
  else if (isValidElement<{ children?: ReactNode }>(node)) {
    if (node.type === "button") out.push(node as (typeof out)[number]);
    buttons(node.props.children, out);
  }
  return out;
}
const click = async (label: string, props?: Props) => {
  const b = buttons(render(props)).find((x) => text(x.props.children) === label);
  if (!b) throw new Error(`no button "${label}"`);
  await b.props.onClick();
};
const fetchMock = vi.fn();

beforeEach(() => {
  h.state = [];
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
});
afterAll(() => vi.unstubAllGlobals());

describe("ResolveSession", () => {
  it("shows both answers, named after the session", () => {
    const html = renderToStaticMarkup(createElement(ResolveSession, PROPS));
    expect(html).toContain("It ran: take the register");
    expect(html).toContain('aria-label="It ran: Tuesday Maths"');
    expect(html).toContain('aria-label="It did not run: Tuesday Maths"');
    expect(html).not.toContain('role="alert"');
  });

  it("It ran: PUTs COMPLETED and goes to the register", async () => {
    await click("It ran: take the register");
    expect(fetchMock).toHaveBeenCalledWith("/api/academic/sessions/sess1", expect.objectContaining({ method: "PUT", body: JSON.stringify({ status: "COMPLETED" }) }));
    expect(h.push).toHaveBeenCalledWith("/dashboard/tutor/attendance/sess1");
  });

  it("It ran without a register link (Today in the centre) stays on the page", async () => {
    await click("It ran", { sessionId: "sess1", title: "Tuesday Maths" });
    expect(h.push).not.toHaveBeenCalled();
    expect(h.refresh).toHaveBeenCalled();
  });

  it("It did not run asks first; Back changes nothing; Yes PUTs CANCELLED", async () => {
    await click("It did not run");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(text(render())).toContain("Mark as not run?");

    await click("Back");
    expect(text(render())).not.toContain("Mark as not run?");
    expect(fetchMock).not.toHaveBeenCalled();

    await click("It did not run");
    await click("Yes, it did not run");
    expect(fetchMock).toHaveBeenCalledWith("/api/academic/sessions/sess1", expect.objectContaining({ body: JSON.stringify({ status: "CANCELLED" }) }));
    expect(h.refresh).toHaveBeenCalled();
    expect(h.push).not.toHaveBeenCalled();
  });

  it("negative: a refused save shows the server's reason and does not move on", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ error: "Only SCHEDULED sessions can be resolved" }), { status: 409 }));
    await click("It ran: take the register");
    expect(h.push).not.toHaveBeenCalled();
    expect(text(render())).toContain("Only SCHEDULED sessions can be resolved");
  });

  it("edge: no network says so", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    await click("It ran: take the register");
    expect(text(render())).toContain("Couldn't reach the server");
  });
});

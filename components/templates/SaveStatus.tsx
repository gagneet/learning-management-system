// @featuretrace:page-templates — The words inside a SaveBar's status: saved (green), error (red, announced as an alert), or nothing.
// Layer: frontend
// Related: components/templates/FormPage.tsx (SaveBar renders the role="status" wrapper)
// Tests: tests/api/p7-admin-pages.test.ts
export type SaveState = { kind: "idle" | "saving" | "saved" | "error"; message?: string };

export function SaveStatus({ state }: { state: SaveState }) {
  if (!state.message) return null;
  return state.kind === "error" ? (
    <span role="alert" className="text-need-help dark:text-red-300">
      {state.message}
    </span>
  ) : (
    <span className="text-need-ok dark:text-green-300">{state.message}</span>
  );
}

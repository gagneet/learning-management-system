// @featuretrace:page-templates — The words inside a SaveBar's status: saved (green), error (red, announced as an alert), or nothing.
// Layer: frontend
// Related: components/templates/FormPage.tsx (SaveBar renders the role="status" wrapper)
//          components/ui/Banner.tsx (FormMessage, NOT-3)
// Tests: tests/api/p7-admin-pages.test.ts
import { FormMessage } from "@/components/ui/Banner";

export type SaveState = { kind: "idle" | "saving" | "saved" | "error"; message?: string };

export function SaveStatus({ state }: { state: SaveState }) {
  if (!state.message) return null;
  // Saved words sit inside SaveBar's role="status" already, so only the error carries its own role.
  return state.kind === "error" ? (
    <FormMessage as="span" size="inherit">{state.message}</FormMessage>
  ) : (
    <span className="text-notice-success-ink dark:text-green-300">{state.message}</span>
  );
}

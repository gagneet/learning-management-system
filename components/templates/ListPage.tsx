// @featuretrace:page-templates — Template B (list): header with the one primary action, toolbar, rows (table or cards), pager / empty state.
// Layer: frontend
// Related: components/list/* (ListToolbar, Pager, EmptyState, SortHeader — URL-driven, lib/list-params.ts)
// Tests: tests/api/page-templates.test.ts
import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageBody } from "./PageBody";

export function ListPage({
  eyebrow, title, description, actions, toolbar, children, pager, audience = "staff",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** <ListToolbar> (search, filters, sort) or a <Segmented> of tabs. */
  toolbar?: ReactNode;
  /** <DataTable> rows, card rows or <EmptyState>. */
  children: ReactNode;
  pager?: ReactNode;
  /** "young" (ages 5–8): 36/48 padding and the 48 px title. */
  audience?: "staff" | "student" | "young";
}) {
  return (
    <PageBody audience={audience}>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={actions} size={audience === "young" ? "tier1" : audience === "student" ? "tier2" : "staff"} />
      {toolbar}
      {children}
      {pager}
    </PageBody>
  );
}

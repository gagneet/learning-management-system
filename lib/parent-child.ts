// @featuretrace:child-switcher — Which of a parent's children the parent pages show: the header pill's choice, else the first child.
// Layer: domain
// Data flow: ChildSwitcher → cookie al_child → selectedChild(children, cookie) on parent pages
// Related: components/shell/ChildSwitcher.tsx
//          components/shell/AppShellFrame.tsx
export const CHILD_COOKIE = "al_child";

export interface ChildRef {
  id: string;
  name: string;
}

/** The chosen child if it is one of this parent's children (never trust the cookie alone), else the first child. */
export function selectedChild<T extends ChildRef>(children: T[], cookieValue: string | undefined): T | null {
  return children.find((c) => c.id === cookieValue) ?? children[0] ?? null;
}

/** Browser only: remember the chosen child for a year (the server re-checks it against the parent's children). */
export function rememberChild(id: string): void {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${CHILD_COOKIE}=${encodeURIComponent(id)}; path=/; max-age=31536000; samesite=lax${secure}`;
}

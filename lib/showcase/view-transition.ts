import type * as React from "react";

/**
 * Index to detail continuity with React's `<ViewTransition>` (see
 * `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`):
 * names and transition types every edition agrees on, so a project's card,
 * title or object on `/projects` morphs into the same thing on
 * `/projects/<slug>`. The components are in
 * `components/semantic/showcase/view-transition.tsx`.
 */

/** Link `transitionTypes` for going deeper (index to detail, next project). */
export const NAV_FORWARD = "nav-forward";
/** Link `transitionTypes` for coming back (detail to index, previous project). */
export const NAV_BACK = "nav-back";

export const forwardTypes = (): string[] => [NAV_FORWARD];
export const backTypes = (): string[] => [NAV_BACK];

/**
 * A valid, unique `view-transition-name` for one thing on both pages, such as
 * `transitionName("project", slug)` and `transitionName("project-title", slug)`.
 * Characters a CSS identifier cannot take become `-`, and a leading digit is
 * prefixed, so any slug is safe.
 */
export function transitionName(part: string, id: string): string {
  const raw = `${part}-${id}`
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (raw === "" || raw === "none" || raw === "auto") return `vt-${raw || "x"}`;
  return /^[0-9]/.test(raw) ? `vt-${raw}` : raw;
}

/**
 * The `enter` and `exit` map for a page wrapper: `nav-forward` and `nav-back`
 * play the edition's classes, anything else (browser back, refresh, a
 * Suspense reveal) plays nothing. With `allowed` false, nothing plays at all.
 */
export function directionalClasses(
  allowed: boolean,
  classes: { forward: string; back: string }
): React.ViewTransitionClassPerType {
  if (!allowed) return { default: "none" };
  return {
    [NAV_FORWARD]: classes.forward,
    [NAV_BACK]: classes.back,
    default: "none",
  };
}

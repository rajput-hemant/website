/**
 * Carrying a sleeve between the crate and its release's platter, as a
 * page change (styles.css, `ro-stage`). The crate names the sleeve that is
 * pulled; the release's own back link names the sleeve going home and
 * leaves its slug here for the crate to name that sleeve when it mounts.
 */

/** Where a back link leaves the slug of the release going home. */
export const RETURN_KEY = "ro.carry-back";

/** The share of a box, from `top` to `bottom`, inside a viewport `height` tall. */
export function shareOnScreen(
  top: number,
  bottom: number,
  height: number
): number {
  const size = bottom - top;
  if (size <= 0) return 0;
  return Math.max(0, Math.min(bottom, height) - Math.max(top, 0)) / size;
}

/**
 * Worth carrying: at least half of it on screen. A sleeve scrolled away
 * would fly in from off screen, across the header.
 */
export const carryable = (top: number, bottom: number, height: number) =>
  shareOnScreen(top, bottom, height) >= 0.5;

/** The element's box is mostly on screen now. */
export function onScreen(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return carryable(r.top, r.bottom, window.innerHeight);
}

/** The slug at the end of a release's path, or null. */
export function slugOfHref(href: string | null): string | null {
  const match = /\/projects\/([^/?#]+)\/?(?:[?#].*)?$/.exec(href ?? "");
  return match?.[1] ?? null;
}

/** A plain primary click, with motion on: one a page change may carry. */
export function plainClickWithMotion(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    document.documentElement.dataset.motion === "on" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

"use client";

import * as React from "react";

/**
 * What swings when pointed at or focused: the thing hovered, and the part
 * of it that hangs (null: the thing itself).
 */
const SWAYS: readonly (readonly [string, string | null])[] = [
  [".eq-neighbour", ".eq-neighbour-mark"],
  [".eq-pinned", null],
  [".eq-hung-card", null],
  [".eq-line-item", ".eq-line-sheet"],
  [".eq-rail-item", ".eq-hung-picture"],
  [".eq-tag-link", null],
];

/** The part of `target`'s swinging thing that hangs, and the thing itself. */
export function swayTarget(target: Element) {
  for (const [trigger, part] of SWAYS) {
    const host = target.closest(trigger);
    if (!host) continue;
    const hung = part ? host.querySelector(part) : host;
    return hung ? { host, hung } : null;
  }
  return null;
}

/**
 * Hover or focus sets `data-sway` on what hangs, and the swing's own end
 * takes it off: a swing is never cut short when the pointer leaves, so it
 * eases back instead of snapping (styles.css `eq-sway`). Entering from
 * inside the same thing does not start it again. With motion off nothing
 * is set. One delegated listener per kind; no frames run.
 */
export function useHoverSway() {
  React.useEffect(() => {
    const start = (event: Event) => {
      if (document.documentElement.dataset.motion === "off") return;
      if (!(event.target instanceof Element)) return;
      const found = swayTarget(event.target);
      if (!found || found.hung.hasAttribute("data-sway")) return;
      const from =
        event instanceof MouseEvent || event instanceof FocusEvent
          ? event.relatedTarget
          : null;
      if (from instanceof Node && found.host.contains(from)) return;
      found.hung.setAttribute("data-sway", "");
    };
    const end = (event: AnimationEvent) => {
      if (event.animationName !== "eq-sway") return;
      if (event.target instanceof Element) {
        event.target.removeAttribute("data-sway");
      }
    };
    document.addEventListener("pointerover", start);
    document.addEventListener("focusin", start);
    document.addEventListener("animationend", end);
    document.addEventListener("animationcancel", end);
    return () => {
      document.removeEventListener("pointerover", start);
      document.removeEventListener("focusin", start);
      document.removeEventListener("animationend", end);
      document.removeEventListener("animationcancel", end);
    };
  }, []);
}

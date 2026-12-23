"use client";

import * as React from "react";

/** Where in the track the fold has finished opening, as a share of its scroll. */
const OPEN_AT = 0.6;

/**
 * Opens the gatefold without scrolling by hand: the fold is a scroll-driven
 * animation, so opening it is a scroll to the point where it lies flat.
 * Pinned, the cover lies beside this button; elsewhere (narrow screens,
 * motion off, no scroll timelines) the fold is already open and CSS hides
 * it.
 */
export function GatefoldOpen({ track }: { track: string }) {
  const open = () => {
    const el = document.getElementById(track);
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const travel = Math.max(0, el.offsetHeight - innerHeight);
    scrollTo({
      top: top + travel * OPEN_AT,
      behavior:
        document.documentElement.dataset.motion === "on" ? "smooth" : "auto",
    });
    // The notes are what the reader came for: put focus on them, quietly.
    document
      .getElementById("notes-heading")
      ?.closest("section")
      ?.focus({ preventScroll: true });
  };
  return (
    <button type="button" className="gatefold-button" onClick={open}>
      Open the sleeve <span aria-hidden>→</span>
    </button>
  );
}

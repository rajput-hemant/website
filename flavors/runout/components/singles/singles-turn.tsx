"use client";

import * as React from "react";
import { voices } from "@/flavors/runout/lib/sound/voices";

import { isSoundOn, playVoice } from "@/lib/sound";

/**
 * Turning a single over. Every single has a "Turn over" button (and its
 * seven-inch, for a pointer, does the same): the disc comes out of its
 * die-cut sleeve, flips in the open to the B-side (one band per
 * highlight, or per line of small print for a role with none) and goes
 * back in, and the notes beside it bring that side forward. It all runs
 * on CSS keyframes from one `data-side` mark on the single, so nothing
 * runs at rest; the server HTML shows both sides as plain text, and the
 * buttons only show once this has loaded.
 */
export function SinglesTurn() {
  React.useEffect(() => {
    const root = document.querySelector<HTMLElement>(".singles");
    if (!root) return;
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const trigger = event.target.closest(
        ".single [data-turn], .single .seven-large"
      );
      const single = trigger?.closest<HTMLElement>(".single");
      const button = single?.querySelector<HTMLButtonElement>("[data-turn]");
      if (!single || !button) return;
      const toB = single.dataset.side !== "B";
      single.dataset.side = toB ? "B" : "A";
      button.setAttribute("aria-pressed", String(toB));
      if (
        isSoundOn() &&
        "userActivation" in navigator &&
        navigator.userActivation.hasBeenActive
      ) {
        playVoice(voices.sleeve);
      }
    };
    root.addEventListener("click", onClick);
    root.toggleAttribute("data-turnable", true);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeAttribute("data-turnable");
    };
  }, []);
  return null;
}

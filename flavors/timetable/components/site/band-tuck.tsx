"use client";

import * as React from "react";

/** The band's brand row; the platform row under it stays in view. */
const NARROW = "(width < 64rem)";
/** Scrolled this far (px) in one direction before the band moves. */
const SLACK = 8;
/** Never tucked this close to the top. */
const TOP = 140;

/**
 * On phones the sign band is two rows (brand and tools, then the four
 * platforms), 108px of an 844px screen. Reading down tucks the brand row
 * away so only the platform row stays; any scroll up brings it back. It is
 * a translate on the sticky band (no layout), driven by `data-band` on
 * <html>, which also shortens `--header-height` so docked things follow.
 */
export function BandTuck() {
  React.useEffect(() => {
    const narrow = window.matchMedia(NARROW);
    const root = document.documentElement;
    let last = window.scrollY;
    let frame = 0;
    const set = (tucked: boolean) => {
      if (tucked) root.dataset.band = "tucked";
      else delete root.dataset.band;
    };
    const read = () => {
      frame = 0;
      const y = window.scrollY;
      const dy = y - last;
      if (!narrow.matches || y < TOP) {
        set(false);
        last = y;
        return;
      }
      if (Math.abs(dy) < SLACK) return;
      // Focus inside the band (keyboard) keeps it whole.
      const focused = document.activeElement?.closest("[data-site-header]");
      set(dy > 0 && !focused);
      last = y;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    const onFocus = (event: FocusEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-site-header]")
      ) {
        set(false);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocus);
      cancelAnimationFrame(frame);
      set(false);
    };
  }, []);
  return null;
}

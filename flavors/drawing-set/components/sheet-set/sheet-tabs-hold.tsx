"use client";

import * as React from "react";

/**
 * Holds the page still when a sheet tab is followed. A tab is a fragment
 * link, so the browser scrolls its sheet to the top, by an amount that
 * depends on how long the page is (the title could vanish on one tab and
 * not another). This puts the scroll back where it was in the next frame,
 * before anything paints, so the tab strip stays where it was clicked and
 * only the sheet under it changes. `:target` still switches the sheet; with
 * no script the sheet's `scroll-margin-top` lands the strip above it.
 */
export function SheetTabsHold() {
  React.useEffect(() => {
    let held: number | null = null;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest("[data-sheet-tab]")) return;
      held = window.scrollY;
      const y = held;
      requestAnimationFrame(() => {
        if (held !== y) return;
        held = null;
        window.scrollTo({ top: y, behavior: "instant" });
      });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}

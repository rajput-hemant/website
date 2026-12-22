"use client";

import * as React from "react";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * The gate on /work: as the notes scroll, the role being read is the frame
 * in the gate on the roll above (drawn in wax by CSS on `data-gate`), and
 * on a narrow strip the roll advances to bring it into view.
 */
export function RollGate({ ids }: { ids: readonly string[] }) {
  const { current } = useSectionProgress(ids, { line: 0.45 });
  React.useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>("[data-roll-item]");
    for (const item of items) {
      if (item.dataset.rollItem === current) {
        item.dataset.gate = "";
        const strip = item.closest<HTMLElement>("[data-scroll-end]");
        if (strip && strip.scrollWidth > strip.clientWidth) {
          strip.scrollTo({
            left: item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2,
            behavior:
              document.documentElement.dataset.motion === "on"
                ? "smooth"
                : "auto",
          });
        }
      } else delete item.dataset.gate;
    }
  }, [current]);
  return null;
}

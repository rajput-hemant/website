"use client";

import * as React from "react";
import { onStop, type WalkStop } from "@/flavors/enfilade/lib/scene/walk";

/**
 * The walkthrough's drawn rooms, one per stop, stacked in the stage. The
 * current one shows; the rest wait at zero opacity and crossfade in as the
 * visitor walks (a cut with motion off). The server marks the entrance.
 */
export function StationPlates({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const show = (stop: WalkStop) => {
      for (const plate of host.querySelectorAll<HTMLElement>("[data-plate]")) {
        plate.toggleAttribute(
          "data-shown",
          plate.dataset.plate === String(stop)
        );
      }
    };
    return onStop(show);
  }, []);
  return (
    <div ref={ref} className="absolute inset-0">
      {children}
    </div>
  );
}

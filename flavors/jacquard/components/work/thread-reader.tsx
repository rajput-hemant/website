"use client";

import * as React from "react";

import { clearHovered, setHovered } from "@/lib/scene/store";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * Reading /work along the thread, no markup of its own: the entry under the
 * reading line thickens its band in the strip, the scrubber walks along its
 * months as the reader goes through it, and the cloth lights its band.
 */
export function ThreadReader({
  roles,
}: {
  /** Role ids in page order, each with where its band starts and how long it runs. */
  roles: { id: string; start: number; length: number }[];
}) {
  const ids = React.useMemo(() => roles.map((role) => role.id), [roles]);
  const { current, progress } = useSectionProgress(ids, { steps: 24 });

  React.useEffect(() => {
    const strip = document.querySelector<HTMLElement>(".thread-strip");
    if (!strip) return;
    strip.toggleAttribute("data-reading", !!current);
    for (const row of strip.querySelectorAll<HTMLElement>(
      "[data-strip-role]"
    )) {
      row.toggleAttribute("data-current", row.dataset.stripRole === current);
    }
    const role = roles.find((r) => r.id === current);
    const scrubber = strip.querySelector<HTMLElement>("[data-scrubber]");
    if (scrubber && role) {
      // Newest first on the page, so reading down walks back in time.
      const at = role.start + role.length * (1 - progress);
      scrubber.style.left = `${(at * 100).toFixed(3)}%`;
    }
  }, [roles, current, progress]);

  React.useEffect(() => {
    if (!current) return;
    const id = `role:${current}`;
    setHovered(id);
    return () => clearHovered(id);
  }, [current]);

  return null;
}

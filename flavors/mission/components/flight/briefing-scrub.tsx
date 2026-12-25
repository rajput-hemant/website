"use client";

import * as React from "react";
import { briefingAt } from "@/flavors/mission/lib/briefing";
import { setScrub } from "@/flavors/mission/lib/scrub";

/**
 * Reading the briefings flies the trajectory: the briefing under the
 * reading line sets mission time to the middle of its phase, so Fig. 2's
 * cursor, the phases on board and the globe's orbits follow the page.
 * Above the first briefing the plot rests on today.
 *
 * The briefing is measured from the page itself on every scroll (once a
 * frame at most) and when a scroll ends, so a jump of any size (Home, a
 * back-to-top link, a restored scroll) lands on the right time; nothing is
 * carried over from the last position. A still page does nothing.
 */
export function BriefingScrub({
  phases,
}: {
  /** In page order: each briefing's id and its phase's midpoint in months from T-0. */
  phases: { id: string; mid: number }[];
}) {
  React.useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const tops = phases.map(
        (p) =>
          document.getElementById(p.id)?.getBoundingClientRect().top ?? null
      );
      const at = briefingAt(tops, innerHeight * 0.5);
      setScrub(at === null ? null : (phases[at]?.mid ?? null));
    };
    const queue = () => {
      frame ||= requestAnimationFrame(measure);
    };
    measure();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("scrollend", measure);
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", queue);
      removeEventListener("scrollend", measure);
      removeEventListener("resize", queue);
      setScrub(null);
    };
  }, [phases]);
  return null;
}

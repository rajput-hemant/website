"use client";

import * as React from "react";
import { setScrub } from "@/flavors/mission/lib/scrub";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * Reading the briefings flies the trajectory: the briefing under the
 * reading line sets mission time to the middle of its phase, so Fig. 2's
 * cursor, the phases on board and the globe's orbits follow the page.
 * Above the first briefing the plot rests on today. Renders nothing.
 */
export function BriefingScrub({
  phases,
}: {
  /** In page order: each briefing's id and its phase's midpoint in months from T-0. */
  phases: { id: string; mid: number }[];
}) {
  const ids = React.useMemo(() => phases.map((p) => p.id), [phases]);
  const { index, progress } = useSectionProgress(ids, { line: 0.5 });
  const reading = index > 0 || progress > 0;
  const mid = reading ? (phases[index]?.mid ?? null) : null;
  const midRef = React.useRef(mid);
  React.useEffect(() => {
    midRef.current = mid;
    setScrub(mid);
  }, [mid]);
  // Back above the first briefing the plot rests on today again, however
  // fast the reader got there (the section hook only measures sections near
  // the viewport). Scroll events only, so a still page does nothing.
  React.useEffect(() => {
    const first = ids[0] ? document.getElementById(ids[0]) : null;
    if (!first) return;
    let above = false;
    const check = () => {
      const now = first.getBoundingClientRect().top > innerHeight * 0.5;
      if (now === above) return;
      above = now;
      setScrub(now ? null : midRef.current);
    };
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, [ids]);
  React.useEffect(() => () => setScrub(null), []);
  return null;
}

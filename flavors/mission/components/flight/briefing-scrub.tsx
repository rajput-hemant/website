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
  React.useEffect(() => {
    setScrub(mid);
  }, [mid]);
  React.useEffect(() => () => setScrub(null), []);
  return null;
}

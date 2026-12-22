"use client";

import * as React from "react";
import type { Feature } from "@/flavors/device/lib/features";
import { pad2 } from "@/flavors/device/lib/product";
import { resetStage, setView } from "@/flavors/device/lib/stage-store";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * The product page's one leader line. As each feature's text crosses the
 * reading line the unit turns to that feature's view, and the leader runs
 * from the part on the unit to the edge of the stage on the side the text
 * is on (down to the stage's foot on a phone, where the text is below).
 * The live scene writes the part's point (`--x`, `--y`) only when it moves;
 * the leader shows only over the live unit, since the drawn poster keeps
 * one pose. Decorative: each part's name is in its section's heading.
 */
export function ProductLeader({ features }: { features: readonly Feature[] }) {
  const ids = React.useMemo(() => features.map((f) => f.id), [features]);
  const { current } = useSectionProgress(ids, { line: 0.55 });
  const index = Math.max(
    0,
    features.findIndex((f) => f.id === current)
  );
  const feature = features[index];

  React.useEffect(() => {
    if (feature) setView(feature.view);
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (id === feature?.id) el.dataset.current = "";
      else delete el.dataset.current;
    }
  }, [feature, ids]);

  React.useEffect(() => resetStage, []);

  if (!feature) return null;
  return (
    <span
      aria-hidden
      data-anchor={feature.anchor}
      data-side={feature.side}
      className="product-leader"
    >
      <span className="product-leader-line" />
      <span className="product-leader-dot" />
      <span className="product-leader-label">
        <span className="text-signal-ink">{pad2(index + 1)}</span>{" "}
        {feature.part}
      </span>
    </span>
  );
}

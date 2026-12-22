"use client";

import * as React from "react";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * Marks the band being read (`data-current`) and fills the reading gauge
 * beside the cloth, so the selvedge label of the band under the activation
 * line lights as the cloth below it is woven. No markup of its own.
 */
export function BandProgress({ ids }: { ids: string[] }) {
  const { current, overall } = useSectionProgress(ids, { steps: 12 });
  React.useEffect(() => {
    for (const id of ids) {
      document
        .getElementById(id)
        ?.toggleAttribute("data-current", id === current);
    }
    const gauge = document.querySelector<HTMLElement>("[data-band-gauge]");
    if (gauge) gauge.style.setProperty("--read", String(overall));
  }, [ids, current, overall]);
  return null;
}

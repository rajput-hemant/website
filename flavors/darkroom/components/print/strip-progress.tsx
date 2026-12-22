"use client";

import * as React from "react";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * Moves the test strip's mark (`aria-current="step"`, drawn in wax by CSS)
 * to the exposure whose section is being read.
 */
export function StripProgress({ ids }: { ids: readonly string[] }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const { index } = useSectionProgress(ids);
  React.useEffect(() => {
    const strip = ref.current?.closest("nav");
    if (!strip) return;
    const steps = strip.querySelectorAll<HTMLAnchorElement>(".test-step");
    steps.forEach((step, i) => {
      if (i === Math.max(0, index)) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
  }, [index]);
  return <span ref={ref} hidden />;
}

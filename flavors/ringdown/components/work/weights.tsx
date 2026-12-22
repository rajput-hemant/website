"use client";

import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

export type Weight = {
  id: string;
  company: string;
  years: string;
  /** Months the role ran: the weight's height. */
  months: number;
  current: boolean;
};

/**
 * The roles as brass weights hung on one rod, newest at the top, each as
 * tall as the role was long. A weight is a link to its role; the one for
 * the role being read is lit as the reader scrolls.
 */
export function Weights({
  weights,
  className,
}: {
  weights: readonly Weight[];
  className?: string;
}) {
  const { current } = useSectionProgress(weights.map((w) => w.id));
  return (
    <nav aria-label="Roles" className={cn("rd-weights", className)}>
      <span aria-hidden className="rd-weights-hook" />
      <ol className="rd-weights-stack">
        {weights.map((w) => (
          <li
            key={w.id}
            style={cssVars({
              "--h": `${Math.min(11, 2.75 + w.months * 0.3).toFixed(2)}rem`,
            })}
          >
            <a
              href={`#${w.id}`}
              className="rd-weight"
              aria-current={current === w.id ? "location" : undefined}
              data-running={w.current ? "" : undefined}
            >
              <span className="rd-weight-name">{w.company}</span>
              <span className="rd-weight-years figures">{w.years}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

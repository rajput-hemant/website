"use client";

import * as React from "react";
import { cssVars } from "@/flavors/ringdown/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

/**
 * The card on the bench, and the pen's time across it: the reader winds
 * the pen back through the figure and forward to the lift, by dragging
 * along the card or the rule under it, or by keys on the range input that
 * owns the value. Nothing runs between changes: the stroke is cut by a CSS
 * variable, and the whole figure prints.
 */
export function BenchCard({
  d,
  swings,
  date,
}: {
  /** The figure's path, in plate units. */
  d: string;
  swings: number;
  date: string;
}) {
  const { surfaceRef, inputProps, fraction, dragging } = useDragValue({
    min: 0,
    max: swings,
    step: 1,
    defaultValue: swings,
    axis: "x",
    span: 320,
  });
  const swing = Math.round(fraction * swings);
  const lifted = swing >= swings;
  return (
    <figure
      className="rd-bench-card"
      data-dragging={dragging ? "" : undefined}
      style={cssVars({ "--pen-t": fraction.toFixed(4) })}
    >
      <div ref={surfaceRef} aria-hidden className="rd-bench-surface">
        <span className="rd-sheet relative block aspect-square">
          <svg
            viewBox="-116 -116 232 232"
            focusable="false"
            className="rd-bench-figure absolute inset-[7%] block size-[86%]"
          >
            <path d={d} pathLength={1} className="rd-bench-ink" />
          </svg>
          <span className="rd-plate-number">In hand</span>
        </span>
        <span className="rd-bench-rule">
          <span className="rd-bench-head" />
        </span>
      </div>
      <figcaption className="mt-3 grid gap-1">
        <label htmlFor="bench-pen" className="label">
          The card on the table · {date}
        </label>
        <input
          id="bench-pen"
          {...inputProps}
          type="range"
          aria-valuetext={
            lifted
              ? `Swing ${swings}, the pen lifts`
              : `Swing ${swing} of ${swings}`
          }
          className="rd-dial-input"
        />
        <span className="text-sm text-soft">
          <span className="text-ink figures">
            {lifted
              ? `${swings} swings, the pen lifted`
              : `Swing ${swing} of ${swings}`}
          </span>
          <span data-print="hide">
            {" "}
            · Drag along the card to wind the pen back.
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

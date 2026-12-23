"use client";

import * as React from "react";
import {
  monthLabel,
  upAt,
  type EphemerisRow,
  type Visibility,
} from "@/flavors/almanac/lib/almanac";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

import { VisibilityChart } from "./visibility-chart";

/**
 * The visibility chart with a transit needle: drag across the chart, or
 * use the range under it, to stand on any month and read which bodies were
 * above the horizon then. The chart is an image; the readout and the table
 * that follows carry the facts.
 */
export function TransitScrubber({
  chart,
  rows,
  today,
}: {
  chart: Visibility;
  rows: readonly EphemerisRow[];
  /** Epoch milliseconds of the page's "today", so server and client agree. */
  today: number;
}) {
  const now = new Date(today);
  const first = chart.from * 12;
  const last = Math.min(
    chart.to * 12 + 11,
    now.getFullYear() * 12 + now.getMonth()
  );
  const [month, setMonth] = React.useState(last);
  const { surfaceRef, inputProps, dragging } = useDragValue({
    min: first,
    max: last,
    step: 1,
    value: month,
    onChange: setMonth,
    axis: "x",
    span: 900,
  });
  const span = (chart.to - chart.from + 1) * 12;
  const at = (month - first + 0.5) / span;
  const bodies = upAt(rows, month, now);
  const up = new Set(bodies.map((r) => r.role.id));
  const reading =
    bodies.length === 0
      ? "nothing above the horizon"
      : bodies.map((r) => `${r.role.company} (${r.role.title})`).join(", ");
  return (
    <div>
      <div
        ref={surfaceRef}
        data-dragging={dragging ? "" : undefined}
        className="cursor-ew-resize select-none"
      >
        <VisibilityChart
          chart={chart}
          rows={rows}
          at={at}
          up={up}
          className="max-sm:hidden"
        />
        <VisibilityChart
          chart={chart}
          rows={rows}
          at={at}
          up={up}
          narrow
          className="sm:hidden"
        />
      </div>
      <label className="mt-4 grid gap-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="caps">Transit needle</span>
          <span className="italic-serif text-lead text-ink" aria-hidden>
            {monthLabel(month)}
          </span>
        </span>
        <input
          {...inputProps}
          type="range"
          aria-valuetext={`${monthLabel(month)}: ${reading}`}
          className="ring-range w-full"
        />
      </label>
      <p className="mt-3 text-soft" aria-live="polite">
        <span className="caps text-ink">Up in {monthLabel(month)} </span>
        {bodies.length === 0
          ? "Nothing was above the horizon."
          : bodies.map((r, i) => (
              <React.Fragment key={r.role.id}>
                {i > 0 ? ", " : null}
                <span className="text-ink">{r.role.company}</span>
              </React.Fragment>
            ))}
      </p>
    </div>
  );
}

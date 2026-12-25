"use client";

import * as React from "react";
import { useScrub } from "@/flavors/lens/components/now/use-scrub";
import { pad2 } from "@/flavors/lens/lib/optics";
import {
  focusPoint,
  focusScale,
  traceRays,
  type TraceLens,
} from "@/flavors/lens/lib/trace";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

import { formatMonthYear } from "@/lib/format";
import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

export type TraceElement = {
  id: string;
  n: number;
  company: string;
  title: string;
  start: number;
  months: number;
  current: boolean;
};

const W = 1000;
const H = 280;
const LEFT = 40;
const RIGHT = 900;
const AXIS = H / 2;
/** Pixels per aperture unit. */
const UNIT = 72;
/** An element's half height, in aperture units. */
const HALF = 1.3;
/** The field slider's degrees, and the slope one degree gives the beam. */
const FIELD = 6;
const SLOPE_PER_DEGREE = 0.0045;

const f = (n: number) => n.toFixed(2);

/** A month index as an ISO date on the first of the month. */
const monthDate = (index: number) => {
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  return `${year}-${String(month).padStart(2, "0")}-01`;
};

/**
 * The prescription as a live ray trace: each role a lens standing at its
 * dates, as thick as it was long, and the beam traced through them to a
 * focus at today. Tilt the incoming light with the field, or drag an
 * element off the axis, and every ray is traced again. Each element is a
 * native range (its decentre) and the field is another, so the keyboard
 * has the same power as the pointer. The list beside it carries the facts.
 */
export function RayTrace({
  elements,
  span,
  origin,
  className,
}: {
  elements: readonly TraceElement[];
  span: number;
  origin: number;
  className?: string;
}) {
  const [field, setField] = React.useState(0);
  // A finger on the field range acts only on a tap or a sideways drag, so
  // an upright swipe that starts on it scrolls the page.
  const fieldScrub = useScrub(
    (t) => setField(Math.round((-FIELD + t * 2 * FIELD) * 2) / 2),
    8
  );
  const [decentre, setDecentre] = React.useState<number[]>(() =>
    elements.map(() => 0)
  );
  const lenses = React.useMemo<TraceLens[]>(
    () =>
      elements.map((e) => ({ x: e.start + e.months / 2, weight: e.months })),
    [elements]
  );
  const k = React.useMemo(() => focusScale(lenses, span), [lenses, span]);
  const rays = traceRays(lenses, span, k, field * SLOPE_PER_DEGREE, decentre);
  const point = focusPoint(rays);
  const focus = point?.[0] ?? null;
  const height = point?.[1] ?? 0;
  const X = (months: number) => LEFT + (months / span) * (RIGHT - LEFT);
  const Y = (units: number) => AXIS - units * UNIT;
  const longest = Math.max(1, ...elements.map((e) => e.months));
  const disturbed = field !== 0 || decentre.some((d) => d !== 0);

  const when =
    focus === null
      ? null
      : Math.abs(focus - span) < 0.5
        ? "today"
        : `${focus < span ? "in" : "after"} ${formatMonthYear(monthDate(origin + Math.round(focus)))}`;
  /* Height off the axis in tenths of the aperture, as a readout would round it. */
  const off = Math.round(height * 100) / 100;
  const where =
    off === 0
      ? "on the axis"
      : `${Math.abs(off).toFixed(2)} ${off > 0 ? "above" : "below"} the axis`;
  const focusText =
    when === null
      ? "The beam leaves parallel"
      : `Comes to focus ${when}, ${where}`;

  return (
    <figure className={cn("trace", className)}>
      <div className="trace-stage">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden
          className="trace-svg"
        >
          <path d={`M0 ${AXIS}H${W}`} className="trace-axis" />
          {elements.map((e, i) => {
            /* Thickness is tenure: the longest role is the thickest glass. */
            const centre = X(e.start + e.months / 2);
            const thick = 6 + (e.months / longest) * 34;
            const x0 = centre - thick / 2;
            const x1 = centre + thick / 2;
            const bulge = 10 + (e.months / longest) * 10;
            const dy = (decentre[i] ?? 0) * UNIT;
            const top = AXIS - HALF * UNIT - dy;
            const bottom = AXIS + HALF * UNIT - dy;
            return (
              <path
                key={e.id}
                d={`M${f(x0)} ${f(top)}Q${f(x0 - bulge)} ${f(AXIS - dy)} ${f(x0)} ${f(bottom)}L${f(x1)} ${f(bottom)}Q${f(x1 + bulge)} ${f(AXIS - dy)} ${f(x1)} ${f(top)}Z`}
                className={cn("trace-lens", e.current && "is-current")}
              />
            );
          })}
          {rays.map((ray) => {
            const last = ray.points[ray.points.length - 1];
            const prior = ray.points[ray.points.length - 2];
            const tail =
              last && prior && last[0] !== prior[0]
                ? last[1] +
                  ((last[1] - prior[1]) / (last[0] - prior[0])) *
                    ((W - X(last[0])) / (RIGHT - LEFT)) *
                    span
                : (last?.[1] ?? 0);
            const d =
              ray.points
                .map(([x, y], i) => `${i ? "L" : "M"}${f(X(x))} ${f(Y(y))}`)
                .join("") + `L${W} ${f(Y(tail))}`;
            return (
              <path
                key={ray.height}
                d={d}
                className={cn(
                  "trace-ray",
                  Math.abs(ray.height) === 1 && "is-rim"
                )}
              />
            );
          })}
          <path
            d={`M${RIGHT} ${AXIS - 110}V${AXIS + 110}`}
            className="trace-now"
          />
          {focus !== null && focus > 0 ? (
            <circle
              cx={f(Math.min(W - 4, X(focus)))}
              cy={f(Math.min(H - 4, Math.max(4, Y(height))))}
              r={4}
              className="trace-focus"
            />
          ) : null}
        </svg>
        <span
          className="trace-now-label micro"
          style={{ left: `${(RIGHT / W) * 100}%` }}
        >
          Now
        </span>
        {elements.map((e, i) => (
          <Handle
            key={e.id}
            element={e}
            low={i % 2 === 1}
            left={(X(e.start + e.months / 2) / W) * 100}
            value={decentre[i] ?? 0}
            onChange={(value) =>
              setDecentre((all) => all.map((d, j) => (j === i ? value : d)))
            }
          />
        ))}
      </div>
      <figcaption className="trace-controls">
        <label className="trace-field">
          <span className="micro">Field</span>
          <span className="trace-field-track" {...fieldScrub}>
            <input
              type="range"
              min={-FIELD}
              max={FIELD}
              step={0.5}
              value={field}
              onChange={(event) => setField(Number(event.currentTarget.value))}
              aria-valuetext={`${field} degrees`}
            />
          </span>
          <output className="figure text-sm">
            {field > 0 ? "+" : ""}
            {field.toFixed(1)}°
          </output>
        </label>
        <p className="micro text-ink" aria-live="polite">
          {focusText}
        </p>
        <button
          type="button"
          className="trace-reset micro"
          disabled={!disturbed}
          onClick={() => {
            setField(0);
            setDecentre(elements.map(() => 0));
          }}
        >
          Realign
        </button>
      </figcaption>
    </figure>
  );
}

/** An element's grip: drag it off the axis, or use its range. */
function Handle({
  element,
  low,
  left,
  value,
  onChange,
}: {
  element: TraceElement;
  /** Set its number lower, so neighbours' numbers never collide. */
  low: boolean;
  left: number;
  value: number;
  onChange: (value: number) => void;
}) {
  const { dragging, surfaceRef, inputProps } = useDragValue({
    min: -1,
    max: 1,
    step: 0.05,
    value,
    onChange,
    axis: "y",
    span: 2 * UNIT,
  });
  return (
    <div
      className="trace-handle"
      data-low={low ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      style={cssVars({
        "--left": `${left.toFixed(3)}%`,
        "--shift": String(value),
      })}
    >
      <div ref={surfaceRef} aria-hidden className="trace-grip">
        <span className="micro">{pad2(element.n)}</span>
      </div>
      <label className="sr-only">
        Decentre element {pad2(element.n)}, {element.company}
        <input
          {...inputProps}
          type="range"
          aria-valuetext={
            value === 0
              ? "on the axis"
              : `${value > 0 ? "up" : "down"} ${Math.abs(value).toFixed(2)}`
          }
        />
      </label>
    </div>
  );
}

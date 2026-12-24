"use client";

import * as React from "react";
import { CarriedNote } from "@/flavors/almanac/components/almanac/carried-note";
import { RingRange } from "@/flavors/almanac/components/almanac/ring-range";
import { capital, spell } from "@/flavors/almanac/lib/almanac";
import {
  carriedDate,
  carryDate,
  nearestIndex,
} from "@/flavors/almanac/lib/almanac-date";
import { LATITUDE } from "@/flavors/almanac/lib/planisphere";
import {
  entriesText,
  hourAt,
  lineAngle,
  shadowLength,
  type DialYear,
} from "@/flavors/almanac/lib/sundial";
import { cn } from "@/flavors/almanac/lib/utils";

import { formatShortDate } from "@/lib/format";
import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

// The dial's drawing, in its own units: the gnomon's root and the rings.
const W = 520;
const OX = 260;
const OY = 292;
const R_LINE = 196;
const R_TEXT = 219;
const GNOMON = 40;
const SHADOW_MAX = 210;
const f = (n: number) => n.toFixed(1);

const at = (angle: number, r: number) => {
  const a = (angle * Math.PI) / 180;
  return { x: OX + Math.sin(a) * r, y: OY - Math.cos(a) * r };
};

/**
 * The dial of the log: a horizontal sundial cut for the planisphere's
 * latitude, whose hour lines are the log's years, the first in the morning
 * and the latest in the afternoon. Drag across the dial, click or tap a
 * year's line, or use the range, and the gnomon's shadow swings to a year (its length follows the sun's
 * height at that hour), settling on the line; the year's entries are read
 * beside it. Nothing moves unless the reader moves it.
 */
export function Sundial({
  years,
  className,
}: {
  years: readonly DialYear[];
  className?: string;
}) {
  const last = Math.max(0, years.length - 1);
  // It opens on the almanac's date when another instrument set one.
  const [carried] = React.useState(() => carriedDate("sundial"));
  const [moved, setMoved] = React.useState(false);
  const [index, setIndex] = React.useState(() => {
    const i = carried
      ? nearestIndex(
          years.map((y) => y.year + 0.5),
          carried.year
        )
      : -1;
    return i >= 0 ? i : last;
  });
  const choose = (i: number) => {
    setIndex(i);
    setMoved(true);
    const y = years[i];
    if (y) carryDate(y.year + 0.5, "sundial", String(y.year));
  };
  const { surfaceRef, inputProps, dragging, setValue } = useDragValue({
    min: 0,
    max: last,
    step: 1,
    value: index,
    onChange: choose,
    axis: "x",
    span: 520,
  });
  const svgRef = React.useRef<SVGSVGElement>(null);
  // A click or tap on the dial turns the sun to the hour line nearest it,
  // by its bearing from the gnomon's root (a click that ends a mouse drag
  // is swallowed by the drag).
  const pick = (event: React.MouseEvent) => {
    const svg = svgRef.current;
    if (!svg || years.length === 0) return;
    const r = svg.getBoundingClientRect();
    const k = W / Math.max(1, r.width);
    const dx = (event.clientX - r.left) * k - OX;
    const dy = OY - (event.clientY - r.top) * k;
    const bearing = (Math.atan2(dx, Math.max(1, dy)) * 180) / Math.PI;
    let best = 0;
    let gap = Infinity;
    years.forEach((line, i) => {
      const d = Math.abs(line.angle - bearing);
      if (d < gap) {
        gap = d;
        best = i;
      }
    });
    setValue(best);
  };
  const year = years[index];
  const hour = hourAt(years, index);
  const angle = lineAngle(hour);
  const length = shadowLength(hour, GNOMON, SHADOW_MAX);
  const count = year ? entriesText(year.entries.length, spell) : "no entry";

  return (
    <div className={cn("sundial-instrument grid gap-x-10 gap-y-5", className)}>
      <div className="min-w-0">
        <div
          ref={surfaceRef}
          aria-hidden
          data-dragging={dragging ? "" : undefined}
          className="cursor-ew-resize select-none"
          onClick={pick}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} 318`}
            focusable="false"
            className="sundial block h-auto w-full"
          >
            {/* The dial plate: a half disc on a south band. */}
            <path
              className="sd-plate"
              d={`M${OX - 250} ${OY}A250 250 0 0 1 ${OX + 250} ${OY}V${OY + 22}H${OX - 250}Z`}
            />
            <path
              className="sd-ring"
              d={`M${OX - R_LINE} ${OY}A${R_LINE} ${R_LINE} 0 0 1 ${OX + R_LINE} ${OY}`}
            />
            <path
              className="sd-ring"
              d={`M${OX - 240} ${OY}A240 240 0 0 1 ${OX + 240} ${OY}`}
            />
            {/* Half-hour ticks on the chapter ring, for the dial's scale. */}
            {Array.from({ length: 25 }, (_, i) => {
              const a = lineAngle(-6 + i * 0.5);
              const p = at(a, 240);
              const q = at(a, i % 2 === 0 ? 249 : 245);
              return (
                <line
                  key={i}
                  className="sd-tick"
                  x1={f(p.x)}
                  y1={f(p.y)}
                  x2={f(q.x)}
                  y2={f(q.y)}
                />
              );
            })}
            {years.map((y, i) => {
              const p = at(y.angle, 34);
              const q = at(y.angle, R_LINE);
              const t = at(y.angle, R_TEXT);
              const on = i === index;
              return (
                <g
                  key={y.year}
                  className="sd-year"
                  data-on={on ? "" : undefined}
                  data-empty={y.entries.length === 0 ? "" : undefined}
                >
                  <line
                    className="sd-line"
                    x1={f(p.x)}
                    y1={f(p.y)}
                    x2={f(q.x)}
                    y2={f(q.y)}
                  />
                  {y.entries.map((e, k) => {
                    const d = at(y.angle, R_LINE - 12 - k * 11);
                    return (
                      <circle
                        key={e.id}
                        className="sd-entry"
                        cx={f(d.x)}
                        cy={f(d.y)}
                        r={3.2}
                      />
                    );
                  })}
                  <text
                    className="sd-label"
                    x={f(t.x)}
                    y={f(t.y)}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {y.year}
                  </text>
                </g>
              );
            })}
            {/* The shadow and the reading edge, turned about the root. */}
            <g
              className="sd-shadow"
              style={{
                transform: `rotate(${f(angle)}deg)`,
                transformOrigin: `${OX}px ${OY}px`,
              }}
            >
              <line
                className="sd-index"
                x1={OX}
                y1={OY - 34}
                x2={OX}
                y2={OY - R_LINE}
              />
              <polygon
                className="sd-shade"
                style={{
                  transform: `scaleY(${(length / SHADOW_MAX).toFixed(3)})`,
                  transformOrigin: `${OX}px ${OY}px`,
                }}
                points={`${OX - 7},${OY} ${OX - 2},${OY - SHADOW_MAX} ${OX + 2},${OY - SHADOW_MAX} ${OX + 7},${OY}`}
              />
            </g>
            {/* The gnomon, seen from above: a wedge on the noon line. */}
            <polygon
              className="sd-gnomon"
              points={`${OX - 3.5},${OY} ${OX},${OY - 72} ${OX + 3.5},${OY}`}
            />
            <circle className="sd-root" cx={OX} cy={OY} r={5} />
            <text
              className="sd-motto"
              x={OX}
              y={OY + 15}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {`Cut for latitude ${LATITUDE}\u00b0 N`}
            </text>
            <text
              className="sd-cardinal"
              x={OX - 238}
              y={OY + 15}
              dominantBaseline="middle"
            >
              W
            </text>
            <text
              className="sd-cardinal"
              x={OX + 238}
              y={OY + 15}
              textAnchor="end"
              dominantBaseline="middle"
            >
              E
            </text>
            <text
              className="sd-cardinal"
              x={OX}
              y={OY - 262}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              N
            </text>
          </svg>
        </div>
        <label className="mt-2 grid gap-1" data-print="hide">
          <span className="flex items-baseline justify-between gap-4">
            <span className="caps">Turn the sun to a year</span>
            <span className="mono text-faint" aria-hidden>
              {hour < 0 ? "a.m." : hour > 0 ? "p.m." : "noon"}
            </span>
          </span>
          <RingRange
            {...inputProps}
            onValue={setValue}
            aria-valuetext={year ? `${year.year}, ${count}` : "no year"}
            className="w-full"
          />
        </label>
        <CarriedNote
          date={moved ? null : carried}
          shown={year ? String(year.year) : undefined}
          className="mt-1"
        />
      </div>
      <div className="min-w-0">
        <p className="caps" aria-live="polite">
          {year ? `${year.year} on the dial · ${count}` : "The log is empty"}
        </p>
        {year && year.entries.length > 0 ? (
          <ol className="mt-2 border-t border-ink">
            {year.entries.map((e) => (
              <li
                key={e.id}
                className="grid grid-cols-[4.25rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-line py-2 leading-snug"
              >
                <time dateTime={e.date} className="mono text-faint">
                  {formatShortDate(e.date)}
                </time>
                <span>{e.text}</span>
              </li>
            ))}
          </ol>
        ) : year ? (
          <p className="mt-2 border-y border-line py-2 italic-serif text-soft">
            Nothing was logged in {year.year}; the hour stays on the dial.
          </p>
        ) : null}
        {year && year.entries.length > 0 ? (
          <a
            href={`#log-${year.year}`}
            className="mt-3 inline-flex min-h-11 items-center italic-serif text-ink underline decoration-accent underline-offset-[0.2em]"
            data-print="hide"
          >
            {capital(`read ${year.year} in the log`)}
          </a>
        ) : null}
      </div>
    </div>
  );
}

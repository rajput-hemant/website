"use client";

import * as React from "react";
import type { Burn } from "@/flavors/mission/lib/burns";
import {
  advance,
  isActive,
  phaseSpan,
  readout,
  type Flight,
} from "@/flavors/mission/lib/flight";
import { onScrub as onScrubStore, setScrub } from "@/flavors/mission/lib/scrub";
import { useToday } from "@/flavors/mission/lib/today";
import {
  NARROW,
  plotFor,
  STRIP,
  timeAt,
  WIDE,
  xAt,
  yearAt,
  yOn,
  type Plot,
} from "@/flavors/mission/lib/trajectory";
import { cn } from "@/flavors/mission/lib/utils";

import { useRangeScrub } from "@/components/semantic/showcase/use-range-scrub";

/** Readout units, each kept whole, joined by dots the line may break at. */
function Units({
  items,
  className,
}: {
  items: readonly string[];
  className?: string | undefined;
}) {
  return (
    <span className={className}>
      {items.map((item) => (
        <React.Fragment key={item}>
          {" · "}
          <span className="whitespace-nowrap">{item}</span>
        </React.Fragment>
      ))}
    </span>
  );
}

const KEYS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 6,
  PageDown: -6,
};

/** One drawing of the plot at one size; the page shows the wide or the narrow one. */
function PlotSvg({
  plot,
  flight,
  t,
  id,
  label,
  valueText,
  onScrub,
  burns,
  className,
}: {
  plot: Plot;
  flight: Flight;
  t: number;
  burns: readonly Burn[];
  id: string;
  label: string;
  valueText: string;
  onScrub: (t: number | null) => void;
  className?: string;
}) {
  const { size, base } = plot;
  const g = plot.tg < 0 ? size.gutter : 0;
  const slot = yearAt(plot, flight, t);
  // Before launch the cursor stands in the middle of its year's slot.
  const x = slot ? (slot.x0 + slot.x1) / 2 : xAt(plot, t);
  const pre = flight.pre;
  // A mouse or pen scrubs as it points; a finger only on a tap or a
  // sideways drag, so a scroll swipe that starts on the plot scrolls.
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * size.width;
    onScrub(timeAt(plot, px, flight.now));
  };
  const scrub = useRangeScrub({
    onScrub: (share) => onScrub(timeAt(plot, share * size.width, flight.now)),
    half: 0,
    fine: "skip",
  });
  const key = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = KEYS[e.key];
    let next: number | null = null;
    if (step !== undefined) next = Math.round(t) + step;
    else if (e.key === "Home") next = plot.tg;
    else if (e.key === "End") next = flight.now;
    if (next === null) return;
    e.preventDefault();
    onScrub(Math.max(plot.tg, Math.min(flight.now, next)));
  };

  // The slider is an HTML element round the drawing, so focus goes back to
  // it when a dialog opened from it closes.
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={Math.round(plot.tg)}
      aria-valuemax={Math.round(flight.now)}
      aria-valuenow={Math.round(t)}
      aria-valuetext={valueText}
      onKeyDown={key}
      onBlur={() => onScrub(null)}
      className={cn("focus-visible:outline-offset-[6px]", className)}
    >
      <svg
        viewBox={`0 0 ${size.width} ${size.height}`}
        aria-hidden
        focusable="false"
        {...scrub}
        onPointerMove={(e) => {
          scrub.onPointerMove?.(e);
          move(e);
        }}
        onPointerDown={(e) => {
          scrub.onPointerDown?.(e);
          move(e);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") onScrub(null);
        }}
        className="traj block h-auto w-full cursor-crosshair touch-pan-y overflow-visible"
      >
        {g ? (
          <>
            <defs>
              <pattern
                id={`${id}-hatch`}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line x1="0" y1="0" x2="0" y2="6" className="hl" />
              </pattern>
            </defs>
            <rect
              x="0"
              y="10"
              width={g}
              height={base - 10}
              fill={`url(#${id}-hatch)`}
            />
            {plot.years.map((year) => {
              const lit = slot?.year === year.year;
              const mid = (year.x0 + year.x1) / 2;
              return (
                <g key={year.year} className={lit ? "py on" : "py"}>
                  <line x1={year.x1} y1={base - 6} x2={year.x1} y2={base} />
                  {year.tests.map((name, i) => (
                    <rect
                      key={name}
                      x={mid - 2.5}
                      y={base - 10 - i * 8}
                      width="5"
                      height="5"
                    >
                      <title>{name}</title>
                    </rect>
                  ))}
                </g>
              );
            })}
            {pre ? (
              <text
                className="tl"
                transform={`translate(9 ${base - 40}) rotate(-90)`}
              >
                {size.compact
                  ? "PRE-LAUNCH"
                  : `PRE-LAUNCH ${pre.from} TO ${pre.to}`}
              </text>
            ) : null}
            <line className="axis" x1="0" y1={base} x2={g + 3} y2={base} />
            <path
              className="axis"
              d={`M${g + 1} ${base + 4}l4 -8M${g + 6} ${base + 4}l4 -8`}
            />
          </>
        ) : null}
        <line
          className="axis"
          x1={g ? plot.x0 - 3 : 0}
          y1={base}
          x2={size.width}
          y2={base}
        />
        {plot.ticks.map((tick, i) => (
          <React.Fragment key={i}>
            <line
              className="tk"
              x1={tick.x}
              y1={base}
              x2={tick.x}
              y2={base + (tick.major ? 6 : 3)}
            />
            {tick.label ? (
              <text
                className={i === 0 ? "tx t0" : "tx"}
                x={tick.x}
                y={base + 17}
                textAnchor="middle"
              >
                {tick.label}
              </text>
            ) : null}
          </React.Fragment>
        ))}
        <path className="red" d={`M${plot.x0} ${base - 1}l-4 -7h8z`} />
        <line className="now" x1={plot.nowX} y1="12" x2={plot.nowX} y2={base} />
        <text className="tx" x={plot.nowX} y="6" textAnchor="middle">
          NOW
        </text>
        {plot.arcs.map((arc) => {
          const on = isActive(arc.phase, t);
          return (
            <React.Fragment key={arc.phase.id}>
              {arc.cont ? <path className="cont" d={arc.cont} /> : null}
              <path className={on ? "arc on" : "arc"} d={arc.d} />
              <text
                className={on ? "al on" : "al"}
                x={arc.label.x}
                y={arc.label.y}
                textAnchor={arc.label.anchor}
              >
                {arc.phase.code}
              </text>
            </React.Fragment>
          );
        })}
        {/* The log's burns: a short firing above the axis at each entry's month. */}
        {burns.map((burn) => {
          const bx = xAt(plot, burn.t);
          const on = Math.round(t) === burn.t;
          const h = 6 + Math.min(burn.count, 4) * 3;
          return (
            <path
              key={burn.t}
              className={on ? "burn on" : "burn"}
              d={`M${bx} ${base - 1}v-${h}M${bx - 2.5} ${base - h + 3}l2.5 -4l2.5 4`}
            />
          );
        })}
        <line className="cur" x1={x} x2={x} y1="12" y2={base} />
        {plot.arcs.map((arc) =>
          isActive(arc.phase, t) ? (
            <circle
              key={arc.phase.id}
              className="dot"
              r="3.6"
              cx={x}
              cy={yOn(plot, arc, t, flight.now)}
            />
          ) : null
        )}
      </svg>
    </div>
  );
}

/**
 * Fig. 2, the trajectory: each phase a transfer arc across its real dates,
 * as high as the months served, with the phase list beside it. Pointer,
 * touch or the arrow keys scrub mission time; the arcs, the list and the
 * globe's orbits active then turn red, and the readout names who was on
 * board. At rest it reads today.
 */
export function Trajectory({
  flight: planned,
  figure = 2,
  headingLevel = "h2",
  band = false,
  linkPhases = false,
  burns = [],
  aside,
  className,
}: {
  flight: Flight;
  /** Log entries as burns on the axis, one per month (`burnsOf`). */
  burns?: readonly Burn[];
  figure?: number;
  headingLevel?: "h2" | "h3";
  /** Pinned as the page's spine: the flat strip on a phone, the list from lg. */
  band?: boolean;
  /** Each phase in the list links to its briefing (`#id`). */
  linkPhases?: boolean;
  /** A figure between the plot and the list, from xl. */
  aside?: React.ReactNode;
  className?: string;
}) {
  const today = useToday();
  const flight = React.useMemo(
    () => (today ? advance(planned, today) : planned),
    [planned, today]
  );
  const [scrub, setLocal] = React.useState<number | null>(null);
  const t = scrub ?? flight.now;
  const wide = React.useMemo(() => plotFor(flight, WIDE), [flight]);
  const narrow = React.useMemo(
    () => plotFor(flight, band ? STRIP : NARROW),
    [flight, band]
  );
  const id = React.useId().replace(/[^a-zA-Z0-9-]/g, "");
  const r = readout(flight, t);
  const valueText = [r.head, r.active, r.text].filter(Boolean).join(" · ");
  const Heading = headingLevel;

  const onScrub = (next: number | null) => {
    setLocal(next);
    setScrub(next);
  };
  // Others scrub too (the briefings on /work as they are read): follow them.
  React.useEffect(() => {
    const off = onScrubStore((next) => setLocal(next));
    return () => {
      off();
      setScrub(null);
    };
  }, []);

  const label = "Scrub mission elapsed time, in months from launch";
  return (
    <div
      className={cn(
        "grid gap-x-6 border-t-2 border-ink pt-3 lg:grid-cols-12",
        aside && "max-lg:grid-cols-[minmax(0,1fr)_4.5rem] max-lg:gap-x-3",
        className
      )}
    >
      <Heading
        className={cn(
          "flex flex-wrap justify-between gap-x-6 gap-y-1 label font-medium tracking-[0.06em] text-ink-soft lg:col-span-12",
          // The band holds its height while the readout changes beside Fig. 1.
          aside && "max-lg:min-h-[4.5rem] max-lg:content-start"
        )}
      >
        <span>
          <b className="font-semibold text-ink">Fig. {figure}</b>&nbsp;
          <span className={band ? "max-md:hidden" : undefined}>
            Trajectory. One arc per phase, height = months served
          </span>
        </span>
        <span aria-hidden className="text-ink tabular-nums">
          <span className="whitespace-nowrap">{r.head}</span>
          {r.active ? (
            <>
              {" · "}
              <em className="whitespace-nowrap text-signal not-italic">
                {r.active}
              </em>
            </>
          ) : null}
          <Units
            items={r.items}
            className={band ? "max-md:hidden" : undefined}
          />
          {band ? <Units items={r.codes} className="md:hidden" /> : null}
        </span>
      </Heading>
      <div
        className={cn(
          "mt-2 min-w-0 lg:col-span-9",
          aside ? "max-lg:col-span-2 xl:col-span-7" : null
        )}
      >
        <PlotSvg
          plot={wide}
          flight={flight}
          t={t}
          id={`${id}-w`}
          label={label}
          valueText={valueText}
          onScrub={onScrub}
          burns={burns}
          className="max-md:hidden"
        />
        <PlotSvg
          plot={narrow}
          flight={flight}
          t={t}
          id={`${id}-n`}
          label={label}
          valueText={valueText}
          onScrub={onScrub}
          burns={burns}
          className="md:hidden"
        />
      </div>
      {aside ? (
        <div className="min-w-0 self-end max-lg:col-start-2 max-lg:row-start-1 max-lg:self-start lg:max-xl:hidden xl:col-span-2">
          {aside}
        </div>
      ) : null}
      <ol
        aria-label="Mission phases"
        className={cn(
          "mt-5 self-end lg:col-span-3 lg:mt-0",
          aside && "max-lg:col-span-2",
          band && "max-lg:hidden"
        )}
      >
        {flight.phases.map((phase) => {
          const on = isActive(phase, t);
          return (
            <li
              key={phase.id}
              data-on={on ? "" : undefined}
              className="group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-x-2.5 border-b border-rule py-[3px] first:border-t"
            >
              <b className="font-mono text-[0.6875rem] leading-[1.3] font-semibold text-ink-faint group-data-on:text-signal">
                {phase.code}
              </b>
              {linkPhases ? (
                <a
                  href={`#${phase.id}`}
                  className="-my-1 inline-block py-1 font-display text-[0.84375rem] leading-[1.15] font-bold group-data-on:text-signal fine:hover:underline"
                >
                  {phase.company}
                </a>
              ) : (
                <span className="font-display text-[0.84375rem] leading-[1.15] font-bold group-data-on:text-signal">
                  {phase.company}
                </span>
              )}
              <i className="font-mono text-[0.625rem] leading-[1.3] tracking-[0.04em] text-ink-faint not-italic">
                {phaseSpan(flight, phase)}
              </i>
              <small className="col-start-2 col-end-4 text-xs leading-[1.2] text-ink-soft">
                {phase.title}
              </small>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

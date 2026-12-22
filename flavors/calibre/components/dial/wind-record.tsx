"use client";

import * as React from "react";
import { cssVars } from "@/flavors/calibre/lib/css-vars";
import { detent } from "@/flavors/calibre/lib/detent";
import {
  arcPath,
  arcsAt,
  onScale,
  recordMonth,
  SCALE_GAP,
  trimArc,
} from "@/flavors/calibre/lib/movement";
import { cn } from "@/flavors/calibre/lib/utils";

import { pad2 } from "@/lib/pad2";
import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

/** One role on the record, as plain data for the client. */
export type WindArc = {
  id: string;
  /** Arc number, oldest first, as the entries below print it. */
  n: number;
  company: string;
  title: string;
  span: string;
  note: string | null;
  ring: number;
  from: number;
  to: number;
  current: boolean;
};

type Props = {
  months: number;
  start: number;
  /** Rings in use on the dial. */
  rings: number;
  years: readonly { year: number; at: number }[];
  arcs: readonly WindArc[];
};

const OUTER = 40;

/**
 * The service record you can wind. One large subdial, a hand from the
 * centre to the rim, and the month under the hand read in the panel beside
 * it. Drag the hand round the dial (or the dial itself), use the arrow keys
 * on its slider, or the buttons: the hand steps a month at a time, the arcs
 * running that month light up, and their entries slide into the panel. The
 * crown clicks once a year. The full entries follow below as plain text, so
 * nothing here is the only way to read a role.
 */
export function WindRecord({ months, start, rings, years, arcs }: Props) {
  const last = months - 1;
  const [month, setMonth] = React.useState(last);
  const [wound, setWound] = React.useState(false);
  const { surfaceRef, inputProps, setValue, dragging } = useDragValue({
    min: 0,
    max: last,
    step: 1,
    value: month,
    onChange: (next) => {
      setWound(true);
      if (Math.floor((start + next) / 12) !== Math.floor((start + month) / 12))
        void detent();
      setMonth(next);
    },
    axis: "angle",
    angleSpan: 360 * (1 - SCALE_GAP),
  });

  const record = { months, start, arcs };
  const lit = arcsAt(record, month);
  const litIds = new Set(lit.map((arc) => arc.id));
  const when = recordMonth(record, month);
  const reading =
    lit.length > 0
      ? lit.map((arc) => `${arc.company}, ${arc.title}`).join("; ")
      : "between entries";
  const valueText = `${when}: ${reading}`;
  const gap = Math.min(6, 26 / Math.max(1, rings));
  const turn = onScale((month + 0.5) / months) * 360;
  const angle = (f: number) => onScale(f) * Math.PI * 2 - Math.PI / 2;
  const names = lit.map((arc) => arc.company).join(", ");

  return (
    <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[min(34rem,calc(100svh-16rem),calc(100%-2rem))] min-w-[min(100%,18rem)]">
        <div
          ref={surfaceRef}
          className={cn(
            "relative aspect-square touch-none rounded-full bg-raise shadow-[inset_0_0_0_1px_var(--color-line-strong),0_1px_0_var(--color-line)] select-none focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-focus fine:cursor-grab",
            dragging && "fine:cursor-grabbing"
          )}
        >
          <svg
            viewBox="0 0 100 100"
            aria-hidden
            focusable="false"
            className="block size-full"
          >
            {Array.from({ length: months + 1 }, (_, i) => {
              const a = angle(i / months);
              const year = (start + i) % 12 === 0 || i === months;
              const r0 = year ? 42 : 45;
              return (
                <line
                  key={i}
                  x1={50 + Math.cos(a) * r0}
                  y1={50 + Math.sin(a) * r0}
                  x2={50 + Math.cos(a) * 47.5}
                  y2={50 + Math.sin(a) * 47.5}
                  className="stroke-ink"
                  strokeWidth={year ? 0.7 : 0.25}
                  strokeOpacity={year ? 0.9 : 0.45}
                />
              );
            })}
            {/* The gap at twelve: the record runs up to it, and stops at now. */}
            <text
              x="50"
              y="9.5"
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="3"
              letterSpacing="0.4"
              className="fill-steel font-spec"
            >
              NOW
            </text>
            {years.map(({ year, at }) => {
              const a = angle(at);
              return (
                <text
                  key={year}
                  x={50 + Math.cos(a) * 38}
                  y={50 + Math.sin(a) * 38}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="3.2"
                  className="fill-soft font-spec"
                >
                  {year}
                </text>
              );
            })}
            {arcs.map((arc) => {
              const on = litIds.has(arc.id);
              return (
                <path
                  key={arc.id}
                  d={arcPath(
                    50,
                    50,
                    OUTER - 10 - arc.ring * gap,
                    ...scaled(trimArc(arc.from, arc.to))
                  )}
                  fill="none"
                  className={cn(
                    "transition-[stroke,stroke-opacity] duration-(--duration-ui)",
                    on ? "stroke-steel" : "stroke-ink"
                  )}
                  strokeOpacity={on ? 1 : 0.28}
                  strokeWidth={Math.max(1.2, gap * (on ? 0.72 : 0.5))}
                  strokeLinecap="round"
                />
              );
            })}
            {/*
              The hand: blued steel to a lume tip on the month ring, open
              where the year numerals run, so it never strikes one out.
            */}
            <g
              className="wind-hand"
              style={cssVars({ "--hand": `${turn}deg` })}
            >
              <line
                x1="50"
                y1="56"
                x2="50"
                y2="16"
                className="stroke-steel"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
              <line
                x1="50"
                y1="9.6"
                x2="50"
                y2="5.6"
                className="stroke-steel"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
              <circle cx="50" cy="7.5" r="1.6" className="wind-lume" />
            </g>
            <circle cx="50" cy="50" r="2.2" className="fill-steel" />
            <circle cx="50" cy="50" r="0.8" className="fill-raise" />
          </svg>
          <label className="sr-only">
            Wind the service record through the months
            <input
              {...inputProps}
              type="range"
              aria-valuetext={valueText}
              className="sr-only"
            />
          </label>
        </div>
        {/* On a narrow page the panel is below: the reading stays with the dial. */}
        <p
          aria-hidden
          data-wind-readout
          className="mt-4 truncate text-center text-sm lg:hidden"
        >
          <span className="spec">Under the hand</span>{" "}
          <b className="font-medium tabular-nums">{when}</b>
          {names ? ` · ${names}` : " · between entries"}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 lg:mt-5 lg:gap-3">
          <WindButton
            onClick={() => setValue(Math.max(0, month - 12))}
            disabled={month === 0}
          >
            <span aria-hidden>↺</span> A year back
          </WindButton>
          <WindButton
            onClick={() => setValue(Math.min(last, month + 12))}
            disabled={month === last}
          >
            A year on <span aria-hidden>↻</span>
          </WindButton>
          <WindButton onClick={() => setValue(last)} disabled={month === last}>
            To this month
          </WindButton>
        </div>
      </div>

      <div className="min-w-0" data-wind-panel>
        <p className="spec">Under the hand</p>
        <p className="mt-2 font-display text-[clamp(2.5rem,1.6rem+3vw,4.5rem)] leading-[0.95] tabular-nums">
          {when}
        </p>
        <div className="mt-8 grid gap-6 border-t border-line pt-6">
          {lit.length === 0 ? (
            <p className="text-lead text-soft">
              Between entries. No role ran this month; wind on to find one.
            </p>
          ) : (
            lit.map((arc) => (
              <div key={arc.id} className="wind-entry grid gap-2">
                <p className="spec">
                  Arc {pad2(arc.n)} · {arc.span} ·{" "}
                  {arc.current ? (
                    <b className="text-steel">Running</b>
                  ) : (
                    "Serviced"
                  )}
                </p>
                <p className="font-display text-[clamp(1.75rem,1.2rem+1.8vw,2.75rem)] leading-[1]">
                  {arc.company}
                </p>
                <p className="text-lead font-medium">{arc.title}</p>
                {arc.note ? (
                  <p className="max-w-[52ch] text-soft">{arc.note}</p>
                ) : null}
                <p>
                  <a
                    href={`#${arc.id}`}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium underline decoration-line-strong underline-offset-4 fine:hover:decoration-steel"
                  >
                    Read the entry <span aria-hidden>↓</span>
                  </a>
                </p>
              </div>
            ))
          )}
        </div>
        <p aria-live="polite" className="sr-only">
          {wound ? valueText : ""}
        </p>
      </div>
    </div>
  );
}

/** An arc's ends on the scale. */
const scaled = ([from, to]: [number, number]): [number, number] => [
  onScale(from),
  onScale(to),
];

function WindButton({ children, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 spec text-spec-lg text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[color,box-shadow,opacity] duration-(--duration-ui) disabled:opacity-40 fine:enabled:hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"
    >
      {children}
    </button>
  );
}

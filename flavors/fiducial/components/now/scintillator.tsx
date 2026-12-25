"use client";

import * as React from "react";
import { pad2 } from "@/flavors/fiducial/lib/collection";
import {
  baseLine,
  pulseAt,
  pulseHeights,
  pulsePath,
  type Scope,
} from "@/flavors/fiducial/lib/instruments";
import { cn, cssVars } from "@/flavors/fiducial/lib/utils";

export type ScintYear = {
  year: string;
  /** Entries the film logged that year: the year's pulse height. */
  count: number;
};

const SCOPE: Scope = { width: 600, height: 150, base: 126, reach: 100 };

/**
 * A scintillator counter for the film below: one paddle per year of the
 * log, its light piped to a phototube and a scope. Press a paddle (or step
 * with the arrow keys) and the paddle flashes and the year's pulse is
 * redrawn on the scope, as tall as the year was busy: the number of
 * entries the film logged that year, with the way down to them. Every
 * pulse is always drawn, faint, so the still scope (no script, motion off,
 * paper) says the same; the flash is a CSS animation that ends, so a lit
 * counter draws nothing.
 */
export function Scintillator({
  years,
  label,
}: {
  years: readonly ScintYear[];
  label: string;
}) {
  const [lit, setLit] = React.useState(-1);
  /** Bumped on every hit, so the same paddle can flash twice. */
  const [shot, setShot] = React.useState(0);
  const bank = React.useRef<HTMLDivElement>(null);
  const n = years.length;
  const heights = pulseHeights(years.map((y) => y.count));
  const total = years.reduce((a, y) => a + y.count, 0);

  const hit = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(n - 1, i));
    setLit(next);
    setShot((s) => s + 1);
    if (focus)
      bank.current
        ?.querySelectorAll<HTMLButtonElement>("[data-paddle]")
        [next]?.focus({ preventScroll: true });
  };

  if (n === 0) return null;
  const tab = lit === -1 ? 0 : lit;
  const phase = shot % 2 === 0 ? "a" : "b";
  const year = lit === -1 ? null : years[lit];
  const entries = (k: number) => `${k} ${k === 1 ? "entry" : "entries"}`;

  return (
    <figure className="fd-scint" data-print="hide" data-phase={phase}>
      <figcaption className="fd-scint-cap">
        <span>Scintillator · {pad2(n)} paddles</span>
        <span>Pulse height: entries in the year</span>
      </figcaption>
      <div className="fd-scint-rig">
        <div
          ref={bank}
          role="toolbar"
          aria-label={label}
          aria-orientation="vertical"
          className="fd-scint-bank"
          onKeyDown={(event) => {
            const at = lit === -1 ? 0 : lit;
            if (event.key === "ArrowDown" || event.key === "ArrowRight") {
              event.preventDefault();
              hit(lit === -1 ? 0 : at + 1, true);
            } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
              event.preventDefault();
              hit(at - 1, true);
            } else if (event.key === "Home") {
              event.preventDefault();
              hit(0, true);
            } else if (event.key === "End") {
              event.preventDefault();
              hit(n - 1, true);
            }
          }}
        >
          {years.map((y, i) => (
            <button
              key={y.year}
              type="button"
              data-paddle=""
              tabIndex={i === tab ? 0 : -1}
              aria-pressed={i === lit}
              aria-label={`Paddle ${y.year}: ${entries(y.count)}`}
              className="fd-scint-paddle"
              data-lit={i === lit ? "" : undefined}
              style={cssVars({ "--h": (heights[i] ?? 0.2).toFixed(3) })}
              onClick={() => hit(i)}
            >
              <span aria-hidden className="fd-scint-id figures">
                {y.year}
              </span>
              <span aria-hidden className="fd-scint-slab" />
            </button>
          ))}
        </div>
        <svg
          aria-hidden
          focusable="false"
          viewBox="0 0 120 100"
          preserveAspectRatio="none"
          className="fd-scint-guide"
        >
          <path d="M0 4 L70 38 V62 L0 96 Z" className="fd-scint-fish" />
          <rect
            x="70"
            y="36"
            width="44"
            height="28"
            rx="5"
            className="fd-scint-tube"
          />
          <rect
            x="70"
            y="36"
            width="44"
            height="28"
            rx="5"
            className={cn("fd-scint-cathode", lit !== -1 && "is-on")}
          />
        </svg>
      </div>
      <svg
        aria-hidden
        focusable="false"
        viewBox={`0 0 ${SCOPE.width} ${SCOPE.height}`}
        className="fd-scint-scope"
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1="0"
            x2={SCOPE.width}
            y1={SCOPE.base - f * SCOPE.reach}
            y2={SCOPE.base - f * SCOPE.reach}
            className="fd-scint-grid"
          />
        ))}
        <path d={baseLine(SCOPE)} className="fd-scint-base" />
        {years.map((y, i) => {
          const x = pulseAt(i, n, SCOPE);
          return (
            <g key={y.year}>
              <path
                d={pulsePath(x, heights[i] ?? 0.2, SCOPE)}
                pathLength={1}
                className="fd-scint-pulse"
                data-lit={i === lit ? "" : undefined}
              />
              <text x={x} y={SCOPE.height - 6} className="fd-scint-tick">
                {y.year}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="fd-scint-foot">
        <p aria-live="polite" className="fd-scint-read">
          {year
            ? `${year.year} · ${entries(year.count)} counted, of ${total} on the film`
            : `Press a paddle to count a year of the film: ${entries(total)} in all.`}
        </p>
        <a href={year ? `#log-${year.year}` : "#log"} className="fd-scint-go">
          {year ? `Read ${year.year} on the film` : "Read the film"}
        </a>
      </div>
    </figure>
  );
}

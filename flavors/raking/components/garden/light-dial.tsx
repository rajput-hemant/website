"use client";

import * as React from "react";
import {
  DIAL_FIRST,
  DIAL_LAST,
  formatHour,
  holdHour,
} from "@/flavors/raking/lib/garden/hour";
import { PHASE_NAME, phaseOf } from "@/flavors/raking/lib/garden/light";
import { cn } from "@/flavors/raking/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useRootData } from "@/components/semantic/use-root-data";

import { useHour } from "./use-hour";

const W = 240;
const H = 64;
const TICKS = [6, 9, 12, 15, 18];

const clampDial = (hour: number) =>
  Math.min(DIAL_LAST, Math.max(DIAL_FIRST, hour));

/** The sun's path over the dial, as the light model runs it: up, over, down. */
const arcPoint = (f: number) =>
  [8 + f * (W - 16), H - 10 - Math.sin(Math.PI * f) * (H - 22)] satisfies [
    number,
    number,
  ];

const ARC = Array.from({ length: 33 }, (_, i) => arcPoint(i / 32))
  .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
  .join("");

/**
 * The hour the garden is lit at, as a sun on its arc: drag it across (or
 * use the arrow keys on the slider it stands for) and the light moves, on
 * the live gravel, on the shadows of the drawn stones and on the paper of
 * the screens. "Your own hour" lets it go back to the visitor's clock.
 */
export function LightDial({
  id,
  className,
}: {
  /** Unique per page. */
  id: string;
  className?: string;
}) {
  const { hour, held } = useHour();
  const dark = useRootData("theme", "light") === "dark";
  const shown = hour < 0 ? 9 : clampDial(hour);
  const { fraction, inputProps, surfaceRef } = useDragValue({
    min: DIAL_FIRST,
    max: DIAL_LAST,
    step: 0.25,
    value: shown,
    onChange: holdHour,
    span: W * 1.4,
  });
  const [x, y] = arcPoint(fraction);
  // Out of the dial's day, the visitor's own hour is still the one named:
  // the sun waits at the end of its arc, and the reading says why.
  const night = !held && hour >= 0 && hour !== shown;
  const phase = dark
    ? "moonlight"
    : night
      ? hour < DIAL_FIRST
        ? "before first light"
        : "after dusk"
      : PHASE_NAME[phaseOf(shown)];
  const reading =
    hour < 0 ? "" : `${formatHour(night ? hour : shown)}, ${phase}`;

  return (
    <div className={cn("rl-dial", className)} data-held={held ? "" : undefined}>
      <label htmlFor={id} className="sr-only">
        Hour of the light
      </label>
      <input
        id={id}
        {...inputProps}
        type="range"
        aria-valuetext={reading || undefined}
        className="rl-dial-input"
      />
      <div ref={surfaceRef} aria-hidden className="rl-dial-face">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full overflow-visible"
        >
          <line
            x1="0"
            x2={W}
            y1={H - 10}
            y2={H - 10}
            className="rl-dial-ground"
          />
          <path d={ARC} className="rl-dial-arc" />
          {TICKS.map((t) => {
            const [tx] = arcPoint((t - DIAL_FIRST) / (DIAL_LAST - DIAL_FIRST));
            return (
              <g key={t}>
                <line
                  x1={tx}
                  x2={tx}
                  y1={H - 13}
                  y2={H - 7}
                  className="rl-dial-tick"
                />
                <text x={tx} y={H + 4} className="rl-dial-hour">
                  {t}
                </text>
              </g>
            );
          })}
          <g
            className="rl-dial-sun"
            style={{
              transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`,
            }}
          >
            <circle r="13" className="rl-dial-halo" />
            <circle r="6.5" className="rl-dial-disc" />
          </g>
        </svg>
      </div>
      <p className="rl-dial-read">
        <span className="label">Light</span>{" "}
        <span className="text-ink figures">{reading}</span>
      </p>
      <button
        type="button"
        onClick={() => holdHour(null)}
        hidden={!held}
        className="rl-dial-reset"
      >
        Your own hour
      </button>
    </div>
  );
}

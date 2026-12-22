"use client";

import * as React from "react";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

/** How far the dial turns from its least to its most, in degrees. */
const SWEEP = 270;
/** Steps on the native range under the dial. */
export const DIAL_STEPS = 1000;

export type DialTick = { at: number; label: string };

/**
 * A brass dial, knurled at its rim, over an engraved scale. The value
 * belongs to a native range input (arrow keys, Page Up and Down, Home and
 * End, a screen reader's own controls); the dial face is the pointer's
 * way in: a mouse or pen turns it round its centre, a finger drags it
 * across (a vertical swipe still scrolls). `value` runs 0 to 1.
 */
export function BrassDial({
  label,
  value,
  onChange,
  ticks,
  valueText,
  readout,
  className,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  ticks: readonly DialTick[];
  valueText: string;
  readout: React.ReactNode;
  className?: string;
}) {
  const id = React.useId();
  const { surfaceRef, inputProps, fraction, dragging } = useDragValue({
    min: 0,
    max: DIAL_STEPS,
    step: 1,
    value: Math.round(value * DIAL_STEPS),
    onChange: (n) => onChange(n / DIAL_STEPS),
    axis: "angle",
    angleSpan: SWEEP,
    span: 260,
  });
  const turn = fraction * SWEEP - SWEEP / 2;
  return (
    <div
      className={cn("rd-dial grid justify-items-center gap-3", className)}
      data-dragging={dragging ? "" : undefined}
    >
      <div
        ref={surfaceRef}
        aria-hidden
        className="rd-dial-body relative aspect-square w-full cursor-grab select-none"
      >
        <svg viewBox="-100 -100 200 200" className="absolute inset-0 size-full">
          <circle r="96" className="rd-dial-scale-ring" />
          {Array.from({ length: 55 }, (_, i) => {
            const a = ((i / 54) * SWEEP - SWEEP / 2 - 90) * (Math.PI / 180);
            const long = i % 9 === 0;
            const r0 = long ? 84 : 88;
            return (
              <line
                key={i}
                x1={(Math.cos(a) * r0).toFixed(2)}
                y1={(Math.sin(a) * r0).toFixed(2)}
                x2={(Math.cos(a) * 94).toFixed(2)}
                y2={(Math.sin(a) * 94).toFixed(2)}
                className="rd-dial-tick"
              />
            );
          })}
          {ticks.map((t) => {
            const a = (t.at * SWEEP - SWEEP / 2 - 90) * (Math.PI / 180);
            return (
              <g key={t.label}>
                <line
                  x1={(Math.cos(a) * 80).toFixed(2)}
                  y1={(Math.sin(a) * 80).toFixed(2)}
                  x2={(Math.cos(a) * 94).toFixed(2)}
                  y2={(Math.sin(a) * 94).toFixed(2)}
                  className="rd-dial-tick rd-dial-tick-major"
                />
              </g>
            );
          })}
        </svg>
        {ticks.map((t) => {
          const a = (t.at * SWEEP - SWEEP / 2 - 90) * (Math.PI / 180);
          return (
            <span
              key={t.label}
              className="rd-dial-numeral"
              style={cssVars({
                "--x": `${(50 + Math.cos(a) * 58).toFixed(2)}%`,
                "--y": `${(50 + Math.sin(a) * 58).toFixed(2)}%`,
              })}
            >
              {t.label}
            </span>
          );
        })}
        <div
          className="rd-dial-knob"
          style={cssVars({ "--turn": `${turn.toFixed(2)}deg` })}
        >
          <span className="rd-dial-index" />
        </div>
      </div>
      <label
        htmlFor={id}
        className="grid justify-items-center gap-0.5 text-center"
      >
        <span className="label">{label}</span>
        <span className="text-sm text-ink figures">{readout}</span>
      </label>
      <input
        id={id}
        {...inputProps}
        type="range"
        aria-valuetext={valueText}
        data-voice="tap"
        className="rd-dial-input"
      />
    </div>
  );
}

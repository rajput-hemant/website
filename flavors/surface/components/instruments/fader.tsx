"use client";

import * as React from "react";
import { cn, cssVars } from "@/flavors/surface/lib/utils";

import { useInstrument } from "./use-instrument";

/**
 * A long-throw fader. The value belongs to a native vertical range input
 * (keyboard, screen readers, touch), laid invisibly over the slot; the cap
 * is printed first and replaced by the 3D cap once the browser is idle.
 * Faders sharing a `name` are one fader that keeps its place across pages.
 */
export function Fader({
  name,
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
  valueText,
  className,
}: {
  name: string;
  /** The input's accessible name. */
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  valueText?: string | undefined;
  className?: string;
}) {
  const fraction = max > min ? (value - min) / (max - min) : 0;
  const { rootRef, hostRef, handle } = useInstrument((host, options) =>
    import("@/flavors/surface/components/scene/instruments/fader").then((m) =>
      m.attachFader(host, options, name, fraction)
    )
  );

  React.useEffect(() => {
    handle.current?.to(fraction);
  }, [handle, fraction]);

  return (
    <span
      ref={rootRef}
      className={cn("fader relative block", className)}
      style={cssVars({ "--fader": String(fraction) })}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const box = event.currentTarget.getBoundingClientRect();
        handle.current?.lean(
          Math.max(
            -1,
            Math.min(1, (event.clientX - box.left) / box.width - 0.5)
          )
        );
      }}
      onPointerLeave={() => handle.current?.lean(0)}
    >
      <span aria-hidden className="fader-slot" />
      <span aria-hidden data-bench-poster className="fader-cap" />
      <span
        ref={hostRef}
        aria-hidden
        data-bench-host
        className="pointer-events-none absolute inset-0"
      />
      <input
        type="range"
        aria-label={label}
        aria-valuetext={valueText}
        min={min}
        max={max}
        step={step}
        value={value}
        data-voice="none"
        data-cursor="Slide"
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        onPointerDown={() => handle.current?.press(true)}
        onPointerUp={() => handle.current?.press(false)}
        onPointerCancel={() => handle.current?.press(false)}
        className="fader-input"
      />
    </span>
  );
}

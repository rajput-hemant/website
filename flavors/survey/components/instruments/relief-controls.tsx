"use client";

import * as React from "react";
import { instruments } from "@/flavors/survey/lib/scene/instruments";

import { kick } from "@/lib/scene/clock";
import { useSceneStore } from "@/lib/scene/store";
import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const pointOf = (bearing: number) =>
  POINTS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8] ?? "N";

const INTERVALS = [1, 2, 4];

/**
 * The relief's own settings, beside any live relief: drag the sun round the
 * compass to throw the hill shading another way (a range input underneath,
 * so the keys and a screen reader turn it too), and choose the contour
 * interval, which the rings ease to. Shown only while the relief is drawn
 * in 3D; the flat sheet has no light to move.
 */
export function ReliefControls({ host }: { host: HTMLElement }) {
  const live = useSceneStore((s) => s.live && s.tier > 0);
  const id = React.useId();
  const [interval, setInterval] = React.useState(instruments.interval);
  const {
    value: sunValue,
    inputProps: sunInput,
    surfaceRef: sunSurface,
  } = useDragValue({
    min: 0,
    max: 359,
    step: 1,
    defaultValue: instruments.sunBearing,
    axis: "angle",
    angleSpan: 360,
    span: 360,
    onChange: (bearing) => {
      instruments.sunBearing = bearing;
      kick();
    },
  });

  React.useEffect(() => {
    host.toggleAttribute("hidden", !live);
  }, [host, live]);

  const a = ((sunValue - 90) * Math.PI) / 180;
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <div className="flex items-center gap-3 rounded-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-water">
        <div
          ref={sunSurface}
          aria-hidden
          className="relative size-14 shrink-0 cursor-grab touch-pan-y rounded-full border border-rule-strong bg-sheet active:cursor-grabbing"
        >
          <svg viewBox="-30 -30 60 60" className="size-full overflow-visible">
            <path
              d="M0 -26V-20M0 20V26M-26 0H-20M20 0H26"
              className="stroke-ink-soft"
              strokeWidth="1"
            />
            <text
              y="-12"
              textAnchor="middle"
              className="fill-ink-soft font-sans text-[8px] font-semibold"
            >
              N
            </text>
            <line
              x1="0"
              y1="0"
              x2={Math.cos(a) * 22}
              y2={Math.sin(a) * 22}
              className="stroke-contour"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={Math.cos(a) * 22}
              cy={Math.sin(a) * 22}
              r="5"
              className="fill-contour stroke-sheet"
              strokeWidth="1.5"
            />
          </svg>
        </div>
        <label htmlFor={`${id}-sun`} className="grid gap-0.5">
          <span className="caps text-ink-faint">Sun</span>
          <span className="text-sm tabular-nums">
            From the {pointOf(sunValue)}, {sunValue}°
          </span>
        </label>
        <input
          id={`${id}-sun`}
          {...sunInput}
          {...{
            "aria-valuetext": `From the ${pointOf(sunValue)}, ${sunValue} degrees`,
          }}
          className="sr-only"
        />
      </div>
      <fieldset className="flex items-center gap-3">
        <legend className="caps float-left mr-3 text-ink-faint">
          Contours every
        </legend>
        <div className="flex border border-rule">
          {INTERVALS.map((n) => (
            <label
              key={n}
              className="caps relative flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-3 text-ink-soft has-checked:bg-ink has-checked:text-sheet has-focus-visible:outline-2 has-focus-visible:outline-water"
            >
              <input
                type="radio"
                name={`${id}-interval`}
                value={n}
                checked={interval === n}
                onChange={() => {
                  setInterval(n);
                  instruments.interval = n;
                  kick();
                }}
                className="sr-only"
              />
              {n} {n === 1 ? "month" : "months"}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

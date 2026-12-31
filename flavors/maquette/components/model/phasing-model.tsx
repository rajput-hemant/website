"use client";

import * as React from "react";
import {
  SceneSlot,
  type Pin,
} from "@/flavors/maquette/components/site/scene-slot";
import { setBuilt } from "@/flavors/maquette/lib/model-store";
import {
  clock,
  DAY_END,
  DAY_START,
  describeLight,
  STEP,
} from "@/flavors/maquette/lib/sun";
import { setSunMinutes, useSunMinutes } from "@/flavors/maquette/lib/sun-store";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";
import { useRootData } from "@/components/semantic/use-root-data";

/** The dial's sweep: 07:00 at the left of the arc, 17:30 at its right. */
const SWEEP = 180;

/** A point on the dial's arc at `fraction` of the day, in its 200 by 112 box. */
const onArc = (fraction: number, r: number) => {
  const a = Math.PI - fraction * Math.PI;
  return { x: 100 + Math.cos(a) * r, y: 104 - Math.sin(a) * r };
};

/**
 * The sun dial: a half-round dial over the day of the shadow study. The
 * time belongs to a native range input; dragging round the dial (a finger
 * drags across it) moves the sun, and with it the tower's shadow across
 * the site and over the roles below it.
 */
export function SunDial() {
  const minutes = useSunMinutes();
  const night = useRootData("theme", "light") === "dark";
  const { surfaceRef, inputProps, dragging, fraction } = useDragValue({
    min: DAY_START,
    max: DAY_END,
    step: STEP,
    value: minutes,
    onChange: setSunMinutes,
    axis: "angle",
    angleSpan: SWEEP,
    span: 260,
  });
  const id = React.useId();
  const { reading, valueText } = describeLight(minutes, night);
  const sun = onArc(fraction, 78);
  const hours = Array.from(
    { length: Math.floor(DAY_END / 60) - Math.ceil(DAY_START / 60) + 1 },
    (_, k) => Math.ceil(DAY_START / 60) + k
  );

  return (
    <div className="grid grid-cols-[9.5rem_minmax(0,1fr)] items-center gap-4">
      <div
        ref={surfaceRef}
        aria-hidden
        className="relative cursor-grab touch-pan-y select-none data-[dragging]:cursor-grabbing"
        data-dragging={dragging || undefined}
      >
        <svg viewBox="0 0 200 112" className="block w-full">
          <path
            d="M14 104A86 86 0 0 1 186 104"
            fill="none"
            className="stroke-line-strong"
            strokeWidth="1"
          />
          {hours.map((h) => {
            const f = (h * 60 - DAY_START) / (DAY_END - DAY_START);
            const a = onArc(f, 86);
            const b = onArc(f, h % 3 === 0 ? 74 : 80);
            return (
              <line
                key={h}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className="stroke-soft"
                strokeWidth={h % 3 === 0 ? 1.4 : 0.8}
              />
            );
          })}
          <line
            x1="100"
            y1="104"
            x2={sun.x}
            y2={sun.y}
            className="stroke-ink"
            strokeWidth="1.2"
          />
          <circle cx="100" cy="104" r="3" className="fill-ink" />
          <circle
            cx={sun.x}
            cy={sun.y}
            r="9"
            className={night ? "fill-room stroke-wood" : "fill-wood stroke-cut"}
            strokeWidth="1.5"
          />
          <line
            x1="8"
            y1="104.5"
            x2="192"
            y2="104.5"
            className="stroke-ink"
            strokeWidth="1"
          />
        </svg>
      </div>
      <div className="grid gap-1">
        <label htmlFor={id} className="caps">
          {night ? "Swing the lamp" : "Time of day"}
        </label>
        <p className="font-display text-[1.75rem] leading-none tabular-nums">
          {clock(minutes)}
        </p>
        <p className="text-xs leading-snug text-soft">{reading}</p>
        <input
          id={id}
          {...inputProps}
          type="range"
          aria-valuetext={valueText}
          className="sr-only"
        />
      </div>
    </div>
  );
}

/**
 * The work page's model: the career as one building, a storey per role,
 * oldest at the foot, the current role the basswood frame on top. As the
 * reader goes down the notes (newest first) the building comes down to the
 * storey being read, as it stood then; the sun dial moves the shadow study.
 * `bases` is each role's storey, `roleIds` the notes' ids in page order.
 */
export function PhasingModel({
  board,
  pins,
  roleIds,
  bases,
  children,
}: {
  board: string;
  pins: readonly Pin[];
  roleIds: readonly string[];
  bases: Readonly<Record<string, number>>;
  children: React.ReactNode;
}) {
  const { current } = useSectionProgress(roleIds, { line: 0.4, steps: 2 });
  React.useEffect(() => {
    const base = current ? bases[current] : undefined;
    setBuilt(base === undefined ? Number.POSITIVE_INFINITY : base + 1);
  }, [current, bases]);
  React.useEffect(() => () => setBuilt(Number.POSITIVE_INFINITY), []);

  return (
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
      <div className="self-start lg:sticky lg:top-6 lg:col-span-6">
        <SceneSlot
          route="work"
          board={board}
          pins={pins}
          label="The career as one building, a storey per role"
          hint="Drag to turn the building · turn the dial to move the sun"
          stageClassName="aspect-[5/4] max-sm:aspect-square"
          frames={[
            { aspect: 5 / 4, className: "max-sm:hidden" },
            { aspect: 1, className: "sm:hidden" },
          ]}
        />
        <div data-print="hide" className="mt-4">
          <SunDial />
        </div>
      </div>
      <div className="min-w-0 lg:col-span-6">{children}</div>
    </div>
  );
}

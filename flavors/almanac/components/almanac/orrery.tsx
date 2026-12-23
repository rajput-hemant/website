"use client";

import * as React from "react";
import {
  frontPlanet,
  frontRuns,
  orbitRadii,
  orrery,
  ORRERY_R,
  planetAt,
  stepCase,
  stepRuns,
  TILT,
  type OrreryGroup,
} from "@/flavors/almanac/lib/orrery";
import { cn } from "@/flavors/almanac/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

const TURNS = 4;
const f = (n: number) => n.toFixed(1);

/**
 * A small orrery of the observer's instruments: a planet per case (skill
 * group), a moon per instrument. Turn it by dragging round the sun or with
 * the range, and the case it brings round to the front is read out; or
 * pick any case with the radios (or by clicking its planet). Nothing moves
 * unless the reader moves it.
 */
export function Orrery({
  groups,
  className,
}: {
  groups: readonly OrreryGroup[];
  className?: string;
}) {
  const planets = React.useMemo(() => orrery(groups), [groups]);
  const runs = React.useMemo(
    () => stepRuns(frontRuns(planets, TURNS)),
    [planets]
  );
  const [t, setT] = React.useState(0);
  const [chosen, setChosen] = React.useState(() => frontPlanet(planets, 0));
  // Turning reads the case it brings to the front; the radios still pick any.
  const turn = (next: number) => {
    setT(next);
    const front = frontPlanet(planets, next);
    if (front !== -1) setChosen(front);
  };
  const { surfaceRef, inputProps, dragging } = useDragValue({
    min: 0,
    max: TURNS,
    step: 0.01,
    value: t,
    onChange: turn,
    axis: "angle",
    angleSpan: 360 * TURNS,
    span: 1200,
  });
  const id = React.useId();
  const placed = planets
    .map((p) => ({ p, at: planetAt(p, t) }))
    .sort((a, b) => a.at.depth - b.at.depth);
  const far = placed.filter((x) => x.at.depth < 0);
  const near = placed.filter((x) => x.at.depth >= 0);
  const current = groups[chosen];
  const top = -Math.round(ORRERY_R * Math.sin((TILT * Math.PI) / 180) + 46);

  const planet = ({ p, at }: (typeof placed)[number]) => {
    const scale = 1 + at.depth * 0.14;
    const r = p.size * scale;
    const on = p.index === chosen;
    // Near the sun, set the name away from it so the two never overlap.
    const inner = Math.abs(at.x) < 200;
    const side = inner ? Math.sign(at.x || 1) * -1 : 0;
    const anchor = !inner ? "middle" : at.x < 0 ? "end" : "start";
    return (
      <g
        key={p.id}
        className="orrery-planet"
        data-on={on ? "" : undefined}
        onClick={() => setChosen(p.index)}
      >
        {Array.from({ length: p.moons }, (_, m) => {
          const a = (m / p.moons) * Math.PI * 2 + t * 2;
          return (
            <circle
              key={m}
              className="orrery-moon"
              cx={f(at.x + Math.cos(a) * (r + 12))}
              cy={f(at.y + Math.sin(a) * (r + 12) * 0.5)}
              r={3.4}
            />
          );
        })}
        <circle className="orrery-body" cx={f(at.x)} cy={f(at.y)} r={f(r)} />
        <text
          className="orrery-name"
          x={f(at.x + side * r)}
          y={f(at.y + r + 30)}
          textAnchor={anchor}
        >
          {p.title}
        </text>
      </g>
    );
  };

  return (
    <div className={cn("grid gap-5", className)}>
      <div
        ref={surfaceRef}
        aria-hidden
        data-dragging={dragging ? "" : undefined}
        className="cursor-grab select-none data-dragging:cursor-grabbing"
      >
        <svg
          viewBox={`${-ORRERY_R - 20} ${top} ${ORRERY_R * 2 + 40} ${-top * 2 + 20}`}
          focusable="false"
          className="orrery block h-auto w-full overflow-visible"
        >
          {planets.map((p) => {
            const { rx, ry } = orbitRadii(p);
            return (
              <ellipse
                key={p.id}
                className="orrery-orbit"
                data-on={p.index === chosen ? "" : undefined}
                cx={0}
                cy={0}
                rx={f(rx)}
                ry={f(ry)}
              />
            );
          })}
          {far.map(planet)}
          <circle className="orrery-sun" cx={0} cy={0} r={30} />
          <circle className="orrery-sun-ring" cx={0} cy={0} r={38} />
          {near.map(planet)}
        </svg>
      </div>
      {/* The controls stay on screen; the table under it lists every case. */}
      <label className="grid gap-1" data-print="hide">
        <span className="flex items-baseline justify-between gap-4">
          <span className="caps">Turn a case to the front</span>
          <span className="mono text-faint" aria-hidden>
            {t.toFixed(2)} turns
          </span>
        </span>
        <input
          {...inputProps}
          onKeyDown={(event) => {
            // A step goes to the next case round, never a dwell on one.
            const dir =
              event.key === "ArrowRight" || event.key === "ArrowUp"
                ? 1
                : event.key === "ArrowLeft" || event.key === "ArrowDown"
                  ? -1
                  : 0;
            if (!dir) return;
            event.preventDefault();
            turn(stepCase(runs, t, dir));
          }}
          type="range"
          aria-valuetext={`${t.toFixed(1)} turns; ${current?.title ?? "no case"} at the front`}
          className="ring-range w-full"
        />
      </label>
      <fieldset className="min-w-0" data-print="hide">
        <legend className="caps">Read a case of instruments</legend>
        <div className="mt-2 flex flex-wrap gap-1">
          {groups.map((g, i) => (
            <label
              key={g.id}
              className="flex min-h-11 cursor-pointer items-center gap-2 border border-line-strong px-3 text-soft transition-colors duration-(--duration-ui) has-checked:border-ink has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-focus fine:hover:text-ink"
            >
              <input
                type="radio"
                name={`${id}-case`}
                checked={i === chosen}
                onChange={() => setChosen(i)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="size-2.5 rounded-full border border-current peer-checked:border-accent peer-checked:bg-accent"
              />
              {g.title}
            </label>
          ))}
        </div>
        {current ? (
          <p className="mt-4 text-lead" aria-live="polite">
            <span className="italic-serif text-accent">{current.title}</span>
            <span className="text-faint">
              {" "}
              · {current.items.length}{" "}
              {current.items.length === 1 ? "moon" : "moons"}:{" "}
            </span>
            {current.items.join(", ")}
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}

"use client";

import * as React from "react";
import { SITE } from "@/flavors/mission/lib/scene/poses";
import { cn } from "@/flavors/mission/lib/utils";

import { onSceneEvent } from "@/lib/scene/store";

export type LegId = "transmit" | "answer" | "release";
type Leg = { id: LegId; name: string; line: string };

const TRANSMIT: Leg = {
  id: "transmit",
  name: "Transmit",
  line: "Every transmission is read by hand before it goes out.",
};

/** Procedure 7-A, leg by leg: what the page says each step does. */
export const LEGS: readonly Leg[] = [
  TRANSMIT,
  {
    id: "answer",
    name: "Answer",
    line: "I answer myself, on the same channel.",
  },
  {
    id: "release",
    name: "Release",
    line: "Once approved, the transcript is public.",
  },
];

/** The leg a key moves to from `at`: arrows step and wrap, Home and End jump. */
export function legAfter(at: number, key: string): number | null {
  const n = LEGS.length;
  if (key === "ArrowRight" || key === "ArrowDown") return (at + 1) % n;
  if (key === "ArrowLeft" || key === "ArrowUp") return (at - 1 + n) % n;
  if (key === "Home") return 0;
  if (key === "End") return n - 1;
  return null;
}

/* The drawing, 320 by 260: the ground station low left, the crew high right. */
const STATION = { x: 64, y: 214 };
const CREW = { x: 252, y: 62 };
const UP = `M${STATION.x} ${STATION.y - 14} C 70 120, 150 56, ${CREW.x - 18} ${CREW.y + 4}`;
const DOWN = `M${CREW.x + 4} ${CREW.y + 18} C 268 140, 196 214, ${STATION.x + 22} ${STATION.y - 4}`;

/**
 * Fig. 1 on Ask: the loop itself, ground station to crew and back, in place
 * of a globe. Pick a leg (the three buttons, one tab stop, arrows, Home and
 * End; or point at a leg on the drawing) and it lights while its step of
 * Procedure 7-A reads under it. Sending a transmission runs a signal up the
 * uplink (motion on; a CSS pulse, no frame loop) and lights Transmit. The
 * count is the page's own. Decorative drawing; the buttons and the readout
 * carry everything.
 */
export function LoopFigure({
  total,
  className,
}: {
  /** Transmissions on the loop (the page's count). */
  total: number;
  className?: string;
}) {
  const [at, setAt] = React.useState(0);
  const [sent, setSent] = React.useState(0);
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const leg = LEGS[at] ?? TRANSMIT;

  React.useEffect(
    () =>
      onSceneEvent((event) => {
        if (event.type !== "ask:sent") return;
        setAt(0);
        setSent((n) => n + 1);
      }),
    []
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    const next = legAfter(at, e.key);
    if (next === null) return;
    e.preventDefault();
    setAt(next);
    refs.current[next]?.focus();
  };

  const lit = (id: LegId) => leg.id === id;

  return (
    <figure
      data-loop
      data-leg={leg.id}
      className={cn("m-0 grid gap-3", className)}
    >
      <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 label text-ink-soft">
        <span>
          <b className="font-semibold text-ink">Fig. 1</b>&nbsp; The loop
        </span>
        <span>
          {SITE.lat.toFixed(2)}° N {SITE.lon.toFixed(2)}° E
        </span>
      </p>
      <div className="relative border border-rule bg-panel">
        <svg
          viewBox="0 0 320 260"
          aria-hidden
          className="block h-auto w-full select-none"
        >
          {/* The earth's limb and the station's horizon. */}
          <path
            d="M-10 250 Q 160 196 330 250"
            className="fill-sunk stroke-rule-strong"
            strokeWidth="1"
          />
          {/* Release: the transcript goes out to everyone, rings off the station. */}
          <g className={cn("loop-leg", lit("release") && "is-lit")}>
            {[22, 40, 58].map((r) => (
              <path
                key={r}
                d={`M${STATION.x - r} ${STATION.y + 6} A ${r} ${r} 0 0 1 ${STATION.x + r} ${STATION.y + 6}`}
                fill="none"
                strokeWidth="1.5"
                strokeDasharray="3 4"
              />
            ))}
            <path
              d={`M${STATION.x - 70} ${STATION.y + 20} L${STATION.x + 70} ${STATION.y + 20}`}
              className="loop-hit"
              onPointerEnter={() => setAt(2)}
              onClick={() => setAt(2)}
            />
          </g>
          {/* Answer: the downlink, crew to ground. */}
          <g className={cn("loop-leg", lit("answer") && "is-lit")}>
            <path d={DOWN} fill="none" strokeWidth="2" strokeDasharray="6 5" />
            <path
              d={DOWN}
              className="loop-hit"
              onPointerEnter={() => setAt(1)}
              onClick={() => setAt(1)}
            />
          </g>
          {/* Transmit: the uplink, ground to crew. */}
          <g className={cn("loop-leg", lit("transmit") && "is-lit")}>
            <path d={UP} fill="none" strokeWidth="2" />
            <path
              d={UP}
              className="loop-hit"
              onPointerEnter={() => setAt(0)}
              onClick={() => setAt(0)}
            />
          </g>
          {sent > 0 ? (
            <path
              key={sent}
              d={UP}
              pathLength={100}
              className="loop-pulse"
              fill="none"
              strokeWidth="3.5"
            />
          ) : null}
          {/* The ground station: a dish on its mount. */}
          <g className="fill-ground stroke-ink" strokeWidth="1.5">
            <path
              d={`M${STATION.x - 10} ${STATION.y + 6} L${STATION.x} ${STATION.y - 6} L${STATION.x + 10} ${STATION.y + 6} Z`}
            />
            <path
              d={`M${STATION.x - 16} ${STATION.y - 18} Q ${STATION.x - 4} ${STATION.y - 2} ${STATION.x + 14} ${STATION.y - 14} Z`}
            />
          </g>
          {/* The crew: a capsule, heat shield down. */}
          <g className="fill-ground stroke-ink" strokeWidth="1.5">
            <path
              d={`M${CREW.x - 12} ${CREW.y + 14} L${CREW.x - 6} ${CREW.y - 8} L${CREW.x + 6} ${CREW.y - 8} L${CREW.x + 12} ${CREW.y + 14} Z`}
            />
            <path
              d={`M${CREW.x - 13} ${CREW.y + 14} L${CREW.x + 13} ${CREW.y + 14}`}
              className="stroke-signal"
              strokeWidth="3"
            />
          </g>
          <text x={STATION.x - 30} y={STATION.y + 38} className="loop-tag">
            GROUND
          </text>
          <text x={CREW.x - 18} y={CREW.y - 18} className="loop-tag">
            CREW
          </text>
        </svg>
      </div>
      <div
        role="radiogroup"
        aria-label="Legs of the loop"
        onKeyDown={onKeyDown}
        className="grid grid-cols-3 gap-px border border-rule bg-rule"
      >
        {LEGS.map((item, i) => (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={i === at}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
            className={cn(
              "min-h-11 bg-ground px-2 label",
              i === at ? "bg-ink text-ground" : "text-ink fine:hover:bg-panel"
            )}
          >
            {item.name}
          </button>
        ))}
      </div>
      <figcaption className="label" aria-live="polite">
        <b className="font-semibold text-ink">{leg.name}.</b> {leg.line} {total}{" "}
        on the loop.
      </figcaption>
    </figure>
  );
}

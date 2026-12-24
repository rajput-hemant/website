"use client";

import * as React from "react";
import { armPoints, DROP, rocker } from "@/flavors/equipoise/lib/rocker";
import { makeSwing, settle, stepSwing } from "@/flavors/equipoise/lib/swing";
import { cn } from "@/flavors/equipoise/lib/utils";

import { attachGrab } from "./grab";
import { motionOn, useSettle } from "./settle";

/** SVG units per arm unit, and the room kept round the toy. */
const U = 110;
const MARGIN = 70;
/** Above the point: the stem, then the standing sheet (its size at unit area). */
const STEM = 0.4 * U;
const SHEET = 0.42 * U;
/** The pin the toy stands on, from the point down to the floor. */
const PIN = 1.62 * U;
const DISC = 9;
/** A push, in rad/s; a sideways drag of 1 px, in rad. */
const PUSH = 1.1;
const DRAG = 0.004;

const fmt = (n: number) => n.toFixed(1);
const deg = (rad: number) => (rad * 180) / Math.PI;

/**
 * A study's balance toy (`lib/rocker.ts`): its sheet, cut from its slug as
 * the mobile's are, stands on a stem above one point, and its tags hang
 * from two drooping arms, spaced so it balances. Press it (or arrow keys
 * while it has focus) and it rocks and rights itself; drag it sideways and
 * it leans with the hand. With motion off it stands still, level.
 */
export function Rocker({
  outline,
  title,
  tags,
  paint,
  className,
}: {
  /** The study's sheet, from `silhouette(slug).outline` (worked out on the server). */
  outline: readonly number[];
  title: string;
  tags: readonly string[];
  paint: string;
  className?: string;
}) {
  const model = React.useMemo(() => rocker(tags), [tags]);
  const swingRef = React.useRef(
    makeSwing({ omega: model.omega, zeta: model.zeta, limit: 0.55 })
  );
  const button = React.useRef<HTMLButtonElement>(null);
  const toy = React.useRef<SVGGElement>(null);
  const turn = React.useRef(1);

  const reach = model.weights.reduce(
    (far, w) => Math.max(far, Math.abs(w.x)),
    0.35
  );
  const half = reach * U + MARGIN;
  const width = 2 * half;
  const px = half;
  const py = STEM + SHEET * 1.25 + 20;
  const height = py + PIN + 12;

  const draw = React.useCallback(() => {
    const angle = swingRef.current.angle;
    toy.current?.setAttribute(
      "transform",
      `rotate(${fmt(deg(angle))} ${px} ${py})`
    );
  }, [px, py]);

  const wake = useSettle((steps) => {
    const swing = swingRef.current;
    for (let i = 0; i < steps; i += 1) stepSwing(swing);
    const resting = settle(swing);
    draw();
    return !resting;
  });

  const push = React.useCallback(
    (dir: number) => {
      if (!motionOn()) return;
      swingRef.current.velocity += dir * PUSH;
      wake();
    },
    [wake]
  );

  React.useEffect(() => {
    const el = button.current;
    if (!el) return;
    const swing = swingRef.current;
    return attachGrab(el, {
      drag(dx) {
        if (!motionOn()) return;
        const box = el.getBoundingClientRect().width || width;
        swing.hold = Math.max(-0.5, Math.min(0.5, (dx * DRAG * width) / box));
        wake();
      },
      end(dragged, vx) {
        if (!dragged) return;
        swing.hold = null;
        swing.velocity += Math.max(-1.5, Math.min(1.5, vx * 0.0015));
        wake();
      },
    });
  }, [wake, width]);

  const sheet = outline;
  const stemTop = py - STEM;
  let d = "";
  for (let k = 0; k < sheet.length; k += 2) {
    const x = px + (sheet[k] ?? 0) * SHEET;
    const y = stemTop + (sheet[k + 1] ?? 0) * SHEET;
    d += `${k === 0 ? "M" : "L"}${fmt(x)} ${fmt(y)}`;
  }
  d += "Z";
  const arm = (side: -1 | 1) =>
    armPoints(model, side)
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"}${fmt(px + p.x * U)} ${fmt(py + p.y * U)}`
      )
      .join("");

  return (
    <button
      ref={button}
      type="button"
      data-voice="pluck"
      aria-label={`Rock the balance toy for ${title}`}
      className={cn("eq-rocker eq-object block w-full", className)}
      onClick={(event) => {
        if (event.detail === 0) {
          turn.current = -turn.current;
          push(turn.current);
          return;
        }
        const box = event.currentTarget.getBoundingClientRect();
        push(event.clientX < box.left + box.width / 2 ? -1 : 1);
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        push(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <svg
        aria-hidden
        focusable="false"
        viewBox={`0 0 ${fmt(width)} ${fmt(height)}`}
        className="block w-full"
      >
        <path
          className="eq-rocker-pin"
          d={`M${fmt(px)} ${fmt(py + 3)}L${fmt(px - 7)} ${fmt(py + PIN)}H${fmt(px + 7)}Z`}
        />
        <path
          className="eq-rocker-floor"
          d={`M${fmt(px - 60)} ${fmt(py + PIN)}H${fmt(px + 60)}`}
        />
        <g ref={toy} transform={`rotate(0.0 ${px} ${py})`}>
          <path
            className="eq-rocker-rod"
            d={`M${fmt(px)} ${fmt(py)}V${fmt(stemTop)}`}
          />
          <path className={cn("eq-rocker-sheet", paint)} d={d} />
          <path className="eq-rocker-rod" d={`${arm(-1)}${arm(1)}`} />
          {model.weights.map((w) => {
            const x = px + w.x * U;
            const y = py + w.y * U;
            const from = w.side === 0 ? py : y - DROP * U;
            return (
              <g key={`${w.tag}:${w.x}`}>
                <path
                  className="eq-rocker-wire"
                  d={`M${fmt(x)} ${fmt(from)}V${fmt(y - DISC)}`}
                />
                <circle
                  className="eq-rocker-weight"
                  cx={fmt(x)}
                  cy={fmt(y)}
                  r={DISC}
                />
                {w.tag ? (
                  <text
                    className="eq-rocker-tag"
                    x={fmt(x)}
                    y={fmt(y + DISC + 16)}
                    textAnchor="middle"
                  >
                    {w.tag}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>
        <circle className="eq-rocker-point" cx={fmt(px)} cy={fmt(py)} r={3} />
      </svg>
    </button>
  );
}

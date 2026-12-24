"use client";

import * as React from "react";
import {
  bladeSwing,
  FIELD,
  IRIS_BOX,
  IRIS_C,
  openingAt,
  ringRadii,
  sayStop,
  snapStop,
  stopAtDistance,
  type IrisRole,
} from "@/flavors/lens/lib/iris";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

export type IrisEntry = IrisRole & {
  /** "S03": the surface number the lens data gives the role. */
  surface: string;
  title: string;
  /** "Sep 2024". */
  from: string;
};

export type IrisStop = {
  /** "Sep 2024": the earliest start the light reaches at this stop. */
  back: string;
  /** "2 yrs 3 mos": from then to today. */
  span: string;
};

const BLADES = 9;
/** Drawing units a pointer travels sideways to turn the ring one stop. */
const PX_PER_STOP = 34;

/**
 * The iris: the career seen through an iris diaphragm. Each role is a
 * ring in the field, the newest at the centre; stopped down only it
 * passes light, and each stop opened lets the next earlier role in.
 * Turn the ring by dragging sideways across the iris (a finger only once
 * it moves sideways past 8 px, so an upright swipe scrolls), press a ring
 * to open the iris just to it, or use the arrow keys, Home and End on the
 * aperture range. The blades close and open by CSS transition only:
 * nothing runs at rest, and with motion off they move at once.
 */
export function Iris({
  roles,
  stops,
  className,
}: {
  /** Newest first. */
  roles: readonly IrisEntry[];
  /** One per stop, in the same order. */
  stops: readonly IrisStop[];
  className?: string;
}) {
  const id = React.useId();
  const n = roles.length;
  const [v, setV] = React.useState(Math.max(0, n - 1));
  const [dragging, setDragging] = React.useState(false);
  const press = React.useRef<{
    id: number;
    x: number;
    y: number;
    v: number;
    host: HTMLElement;
    turning: boolean;
    touch: boolean;
  } | null>(null);
  const unlisten = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => unlisten.current?.(), []);
  if (n < 2) return null;

  const stop = snapStop(v, n);
  const opening = openingAt(v, n);
  const swing = bladeSwing(opening);
  const radii = ringRadii(n);
  const here = stops[stop];

  const end = (settle: boolean, tapAt?: { x: number; y: number }) => {
    const p = press.current;
    press.current = null;
    unlisten.current?.();
    unlisten.current = null;
    setDragging(false);
    if (!p) return;
    if (tapAt) {
      const box = p.host.getBoundingClientRect();
      if (box.width > 0) {
        const scale = IRIS_BOX / box.width;
        const dx = (tapAt.x - box.left) * scale - IRIS_C;
        const dy = (tapAt.y - box.top) * scale - IRIS_C;
        setV(stopAtDistance(Math.hypot(dx, dy), n));
        return;
      }
    }
    if (settle) setV((value) => snapStop(value, n));
  };

  const turnTo = (p: NonNullable<typeof press.current>, clientX: number) => {
    const box = p.host.getBoundingClientRect();
    const scale = box.width > 0 ? IRIS_BOX / box.width : 1;
    const next = p.v + ((clientX - p.x) * scale) / PX_PER_STOP;
    setV(Math.max(0, Math.min(n - 1, next)));
  };

  return (
    <section
      aria-labelledby={`${id}-h`}
      data-print="hide"
      className={cn("iris", className)}
    >
      <div
        aria-hidden
        className="iris-scope"
        data-drag={dragging ? "" : undefined}
        style={cssVars({
          "--open": opening.toFixed(2),
          "--swing": `${swing.toFixed(2)}deg`,
          "--ring": `${(v * 14).toFixed(2)}deg`,
        })}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          unlisten.current?.();
          const touch = e.pointerType === "touch";
          const p = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            v,
            host: e.currentTarget,
            turning: false,
            touch,
          };
          press.current = p;
          const finish = (ev: PointerEvent) => {
            if (ev.pointerId !== p.id) return;
            const still =
              Math.abs(ev.clientX - p.x) <= 8 &&
              Math.abs(ev.clientY - p.y) <= 8;
            // A press that never travelled opens the iris to the ring under it.
            end(
              true,
              ev.type === "pointerup" && !p.turning && still
                ? { x: ev.clientX, y: ev.clientY }
                : undefined
            );
          };
          window.addEventListener("pointerup", finish);
          window.addEventListener("pointercancel", finish);
          unlisten.current = () => {
            window.removeEventListener("pointerup", finish);
            window.removeEventListener("pointercancel", finish);
          };
          if (!touch) {
            e.preventDefault();
            document
              .getElementById(`${id}-range`)
              ?.focus({ preventScroll: true });
          }
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p || p.id !== e.pointerId) return;
          if (e.buttons === 0) return end(true);
          if (!p.turning) {
            const dx = Math.abs(e.clientX - p.x);
            const dy = Math.abs(e.clientY - p.y);
            if (p.touch && dy > 8 && dy >= dx) return end(false);
            if (dx <= 8 || dx <= dy) return;
            p.turning = true;
            // Turn from here, so the ring does not jump by the slop.
            p.x = e.clientX;
            setDragging(true);
            try {
              p.host.setPointerCapture(e.pointerId);
            } catch {
              // The pointer is already gone.
            }
          }
          turnTo(p, e.clientX);
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        <svg viewBox={`0 0 ${IRIS_BOX} ${IRIS_BOX}`} className="iris-art">
          <defs>
            <clipPath id={`${id}-stop`}>
              <circle cx={IRIS_C} cy={IRIS_C} r={FIELD} />
            </clipPath>
            <radialGradient id={`${id}-light`}>
              <stop offset="0" className="iris-light-core" />
              <stop offset="1" className="iris-light-rim" />
            </radialGradient>
            {radii.map((r, i) => (
              <path
                key={roles[i]?.id ?? i}
                id={`${id}-arc-${i}`}
                d={`M${IRIS_C - (r - 4)} ${IRIS_C}A${r - 4} ${r - 4} 0 0 1 ${IRIS_C + (r - 4)} ${IRIS_C}`}
              />
            ))}
          </defs>
          {/* The barrel and its aperture ring, knurled, turning with the stop. */}
          <circle cx={IRIS_C} cy={IRIS_C} r="196" className="iris-barrel" />
          <g className="iris-ring">
            {Array.from({ length: 90 }, (_, k) => (
              <path
                key={k}
                d={`M${IRIS_C} ${IRIS_C - 194}v12`}
                transform={`rotate(${k * 4} ${IRIS_C} ${IRIS_C})`}
                className="iris-knurl"
              />
            ))}
          </g>
          <path d={`M${IRIS_C - 6} 2h12l-6 9z`} className="iris-index" />
          <circle
            cx={IRIS_C}
            cy={IRIS_C}
            r={FIELD}
            fill={`url(#${id}-light)`}
          />
          {radii.map((r, i) => (
            <g
              key={roles[i]?.id ?? i}
              className="iris-role"
              data-in={i <= stop ? "" : undefined}
            >
              <circle cx={IRIS_C} cy={IRIS_C} r={r} />
              <text>
                <textPath
                  href={`#${id}-arc-${i}`}
                  startOffset="50%"
                  textAnchor="middle"
                >
                  {roles[i]?.company}
                </textPath>
              </text>
            </g>
          ))}
          <g clipPath={`url(#${id}-stop)`}>
            {Array.from({ length: BLADES }, (_, k) => (
              <path
                key={k}
                d={`M${IRIS_C} 6Q${IRIS_C + 12} ${IRIS_C} ${IRIS_C} ${IRIS_BOX - 6}H${IRIS_C + 280}V6Z`}
                className="iris-blade"
                style={cssVars({ "--a": `${(k * 360) / BLADES}deg` })}
              />
            ))}
          </g>
          <circle cx={IRIS_C} cy={IRIS_C} r={FIELD} className="iris-stop" />
        </svg>
      </div>

      <div className="iris-desk">
        <h2 id={`${id}-h`} className="micro">
          <span className="text-ink">The iris</span> · a ring per role, the
          newest at the centre
        </h2>
        <p className="mt-3 max-w-[46ch] text-soft">
          Stopped down, only the work in hand passes light. Open the iris and
          each earlier role joins the beam, until the whole path is in it.
        </p>
        <label htmlFor={`${id}-range`} className="mt-6 block micro text-ink">
          Aperture
        </label>
        <input
          id={`${id}-range`}
          type="range"
          min={0}
          max={n - 1}
          step={1}
          value={stop}
          onChange={(e) => setV(snapStop(Number(e.currentTarget.value), n))}
          aria-valuetext={sayStop(roles, stop)}
          className="iris-range"
        />
        <ol aria-hidden className="iris-scale">
          {roles.map((r, i) => (
            <li key={r.id} data-at={i === stop ? "" : undefined}>
              {i + 1}
            </li>
          ))}
        </ol>
        <p className="iris-reading" aria-live="polite">
          <span className="text-ink">
            {stop + 1} of {n} roles in the beam
          </span>
          {here ? (
            <>
              {" "}
              · light from {here.back}, {here.span}
            </>
          ) : null}
        </p>
        <ol className="iris-roles">
          {roles.map((r, i) => (
            <li key={r.id} data-in={i <= stop ? "" : undefined}>
              <span className="micro figure">{r.surface}</span>
              <span>
                <span className="text-ink">{r.company}</span>, {r.title}
              </span>
              <span className="micro figure">{r.from}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

"use client";

import * as React from "react";
import {
  arcPoint,
  DIAL_GROUND,
  DIAL_H,
  DIAL_TICKS,
  DIAL_W,
  faceFraction,
} from "@/flavors/raking/lib/garden/dial";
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

const W = DIAL_W;
const H = DIAL_H;

const clampDial = (hour: number) =>
  Math.min(DIAL_LAST, Math.max(DIAL_FIRST, hour));

const ARC = Array.from({ length: 33 }, (_, i) => arcPoint(i / 32))
  .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
  .join("");

/**
 * The hour the garden is lit at, as a sun on its arc: point at a place on
 * the arc, or drag along it, and the sun goes there (or use the arrow keys
 * on the slider it stands for); the light moves, on the live gravel, on
 * the shadows of the drawn stones and on the paper of the screens. A press
 * on an hour figure gives that hour. "Your own hour", under the reading and
 * clear of the arc, lets it go back to the visitor's clock.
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
  // The slider owns the value; the face below sets it by position.
  const { fraction, inputProps, setValue } = useDragValue({
    min: DIAL_FIRST,
    max: DIAL_LAST,
    step: 0.25,
    value: shown,
    onChange: holdHour,
  });
  const faceRef = useSunPointer(setValue);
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
      <div ref={faceRef} aria-hidden className="rl-dial-face">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full overflow-visible"
        >
          <line
            x1="0"
            x2={W}
            y1={DIAL_GROUND}
            y2={DIAL_GROUND}
            className="rl-dial-ground"
          />
          <path d={ARC} className="rl-dial-arc" />
          {DIAL_TICKS.map((t) => {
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
        {/* A space until the clock is read, so the line keeps its height. */}
        <span className="text-ink figures">{reading || "\u00a0"}</span>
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

/** A finger must travel this far, mostly sideways, before it moves the sun. */
const TOUCH_SLOP = 10;

/**
 * The face's pointer: a mouse or pen press puts the sun where it points and
 * a drag carries it along; a finger moves it once it travels sideways (a
 * vertical swipe still scrolls, the face is pan-y) or on a tap. A press
 * released off the face, or a move with no button held, ends the gesture.
 */
function useSunPointer(setValue: (hour: number) => void) {
  const ref = React.useRef<HTMLDivElement>(null);
  const set = React.useEffectEvent(setValue);

  React.useEffect(() => {
    const face = ref.current;
    if (!face) return;
    let pointerId = -1;
    let touch = false;
    let moving = false;
    let startX = 0;
    let startY = 0;

    const toHour = (e: PointerEvent) => {
      const r = face.getBoundingClientRect();
      if (!r.width || !r.height) return;
      // The svg keeps the face's proportions: one scale for both axes.
      const scale = W / r.width;
      const f = faceFraction(
        (e.clientX - r.left) * scale,
        (e.clientY - r.top) * scale
      );
      const hour = DIAL_FIRST + f * (DIAL_LAST - DIAL_FIRST);
      set(hour);
      // A press always holds the hour it points at, even where the slider
      // already rests: before 06:00 the sun waits at 6, and a press on the
      // 6 must still give 06:00 on the first press, not the second.
      holdHour(clampDial(Math.round(hour * 4) / 4));
    };
    const end = (e?: PointerEvent) => {
      if (pointerId < 0) return;
      if (e && e.type === "pointerup" && touch && !moving) toHour(e);
      if (face.hasPointerCapture(pointerId))
        face.releasePointerCapture(pointerId);
      pointerId = -1;
      moving = false;
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || pointerId >= 0) return;
      pointerId = e.pointerId;
      touch = e.pointerType === "touch";
      startX = e.clientX;
      startY = e.clientY;
      moving = !touch;
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
      if (!touch) {
        face.setPointerCapture(e.pointerId);
        toHour(e);
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      // The release was lost (off the window): the gesture is over.
      if (e.buttons === 0) {
        end();
        return;
      }
      if (!moving) {
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);
        if (dx < TOUCH_SLOP || dx < dy) return;
        moving = true;
      }
      toHour(e);
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    face.style.touchAction = "pan-y";
    face.style.userSelect = "none";
    face.style.webkitUserSelect = "none";
    face.addEventListener("pointerdown", down);
    face.addEventListener("pointermove", move);
    face.addEventListener("dragstart", noDrag);
    return () => {
      end();
      face.removeEventListener("pointerdown", down);
      face.removeEventListener("pointermove", move);
      face.removeEventListener("dragstart", noDrag);
      face.style.touchAction = "";
      face.style.userSelect = "";
      face.style.webkitUserSelect = "";
    };
  }, []);

  return ref;
}

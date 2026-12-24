"use client";

import * as React from "react";
import { capital, spell } from "@/flavors/raking/lib/collection";
import { voices } from "@/flavors/raking/lib/sound/voices";
import { cn, cssVars } from "@/flavors/raking/lib/utils";
import {
  clockAt,
  monthName,
  runningAt,
  tiltFor,
  tips,
  type ClockRole,
} from "@/flavors/raking/lib/water-clock";

import { isSoundOn, playVoice } from "@/lib/sound";
import { useMotionOn } from "@/components/semantic/use-root-data";

const times = (n: number) =>
  n === 1 ? "once" : n === 2 ? "twice" : `${spell(n)} times`;

/**
 * When, in a tip, the bamboo strikes its stone: 64% of the tip's 2 s (the
 * `rl-clock-tip` keyframes), so the knock is heard as it is seen.
 */
const STRIKE_S = 1.28;

/** Where the basin holds pebble `k` of the years. */
const pebbleAt = (k: number) => ({
  x: 262 + ((k * 23) % 110),
  y: 194 + (k % 2) * 4,
});

/**
 * The years kept by a bamboo water clock (shishi-odoshi): a month of
 * water runs into the bamboo for every month on the record, and each
 * time a year fills it tips, knocks on its stone and drops a pebble in
 * the basin. Move through the months with the slider (drag, tap, or the
 * arrow keys, Page Up and Down for a year, Home and End) and the bamboo
 * fills and leans, the pebbles count the whole years, and the line under
 * it names the roles running that month. It starts at today, so the
 * still clock (no script, motion off) shows the whole record.
 *
 * A year is an event: the bamboo fills to the brim, tips and pours, swings
 * back and strikes its stone (heard, with sound on, as the garden's knock),
 * and the year's pebble drops into the basin with a ripple. Each month's
 * water runs from the spout for a moment and the level eases up slowly.
 * Every part is a CSS animation that ends; nothing runs at rest, and with
 * motion off the clock simply shows the month.
 */
export function WaterClock({
  roles,
  first,
  now,
  className,
}: {
  roles: readonly ClockRole[];
  /** Month index the first role began. */
  first: number;
  /** Month index of today. */
  now: number;
  className?: string;
}) {
  const total = Math.max(0, now - first);
  const [m, setM] = React.useState(total);
  /** Bumped on each tip, so the knock plays again. */
  const [knock, setKnock] = React.useState(0);
  /** Whether the last tip went forward, a year added (its pebble drops). */
  const [added, setAdded] = React.useState(false);
  const motion = useMotionOn();
  const { years, fill } = clockAt(m);
  const month = first + m;
  const running = runningAt(roles, month);

  const drag = React.useRef({ pointer: -1, x: 0, y: 0, moved: false });
  const endDrag = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => endDrag.current?.(), []);

  /** The month under a point along the track. */
  const valueAt = (track: HTMLElement, x: number) => {
    const r = track.getBoundingClientRect();
    return Math.round(((x - r.left) / Math.max(1, r.width)) * total);
  };

  const stop = () => {
    endDrag.current?.();
    drag.current.pointer = -1;
    drag.current.moved = false;
  };

  const go = (next: number) => {
    const v = Math.max(0, Math.min(total, next));
    if (tips(m, v)) {
      setKnock((k) => k + 1);
      setAdded(v > m);
      if (isSoundOn())
        playVoice(voices.knock, { delay: motion ? STRIKE_S : 0 });
    }
    setM(v);
  };

  return (
    <figure
      data-print="hide"
      className={cn("rl-clock", className)}
      data-knock={knock === 0 ? undefined : knock % 2 === 0 ? "a" : "b"}
      style={cssVars({
        "--tilt": `${tiltFor(fill).toFixed(1)}deg`,
        "--fill": fill.toFixed(3),
      })}
    >
      <svg
        aria-hidden
        focusable="false"
        viewBox="0 0 420 220"
        className="rl-clock-art"
      >
        {/* The spout (kakei) the water comes from. */}
        <path d="M18 54 H118" className="rl-clock-kakei" />
        <path d="M118 54 q8 0 10 10" className="rl-clock-kakei-lip" />
        {/* A month's water: it runs for a moment each time the month moves. */}
        {fill > 0 ? (
          <path key={m} d="M127 64 V98" className="rl-clock-stream" />
        ) : null}
        {/* The post and its pivot. */}
        <path d="M210 112 V196" className="rl-clock-post" />
        {/* Remounted on each tip, so its one-shot tip plays again. */}
        <g key={`tube-${knock}`} className="rl-clock-tube">
          <rect
            x="96"
            y="100"
            width="210"
            height="22"
            rx="11"
            className="rl-clock-bamboo"
          />
          <rect
            x="99"
            y="103"
            width="68"
            height="16"
            rx="8"
            className="rl-clock-water"
            style={cssVars({ "--w": fill.toFixed(3) })}
          />
          <path d="M168 100 V122 M246 100 V122" className="rl-clock-node" />
          <circle cx="210" cy="111" r="4" className="rl-clock-pin" />
        </g>
        {/* What it pours, from the open end at the bottom of its tip. */}
        <path
          key={`spill-${knock}`}
          d="M113 166 q-3 12 -2 28"
          className="rl-clock-spill"
        />
        {/* The stone it knocks on, and the basin with a pebble per year. */}
        <path
          key={`knock-${knock}`}
          d="M300 168 q16 -14 34 -4 q10 8 -2 18 h-30 z"
          className="rl-clock-knock"
        />
        <ellipse cx="320" cy="196" rx="86" ry="14" className="rl-clock-basin" />
        {knock > 0 ? (
          <g
            key={`ripple-${knock}`}
            className="rl-clock-ripple"
            style={cssVars({
              "--px": `${(years > 0 && years <= 12 ? pebbleAt(years - 1).x : 320).toFixed(0)}px`,
              "--py": `${(years > 0 && years <= 12 ? pebbleAt(years - 1).y : 196).toFixed(0)}px`,
            })}
          >
            <ellipse cx="0" cy="0" rx="22" ry="5" />
            <ellipse cx="0" cy="0" rx="22" ry="5" />
          </g>
        ) : null}
        {Array.from({ length: Math.min(years, 12) }, (_, k) => {
          const at = pebbleAt(k);
          const fresh = added && knock > 0 && k === years - 1;
          return (
            <ellipse
              key={fresh ? `${k}-${knock}` : k}
              cx={at.x}
              cy={at.y}
              rx="7"
              ry="4"
              className="rl-clock-pebble"
              data-fresh={fresh ? "" : undefined}
            />
          );
        })}
        <path d="M0 196 H420" className="rl-clock-ground" />
      </svg>
      <figcaption className="rl-clock-cap">
        <p className="rl-clock-label">
          <span id="rl-clock-label" className="label">
            Month on the record
          </span>
          <span className="rl-clock-month">{monthName(month)}</span>
        </p>
        <div
          role="slider"
          tabIndex={0}
          aria-labelledby="rl-clock-label"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={m}
          aria-valuetext={`${monthName(month)}, ${m} months on the record`}
          className="rl-clock-range"
          style={cssVars({
            "--at": total === 0 ? "1" : (m / total).toFixed(4),
          })}
          onKeyDown={(event) => {
            const step: Record<string, number> = {
              ArrowRight: 1,
              ArrowUp: 1,
              ArrowLeft: -1,
              ArrowDown: -1,
              PageUp: 12,
              PageDown: -12,
            };
            const d = step[event.key];
            if (d !== undefined) {
              event.preventDefault();
              go(m + d);
            } else if (event.key === "Home" || event.key === "End") {
              event.preventDefault();
              go(event.key === "Home" ? 0 : total);
            }
          }}
          onPointerDown={(event) => {
            if (event.pointerType === "mouse" && event.button !== 0) return;
            endDrag.current?.();
            const track = event.currentTarget;
            const d = {
              pointer: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              moved: false,
            };
            drag.current = d;
            // A mouse or pen sets the month at once; a finger waits to see
            // whether it is a tap, a sideways drag, or the page's scroll.
            if (event.pointerType !== "touch")
              go(valueAt(track, event.clientX));
            const finish = (e: PointerEvent) => {
              if (e.pointerId !== d.pointer) return;
              if (e.type === "pointerup" && !d.moved)
                go(valueAt(track, e.clientX));
              stop();
            };
            window.addEventListener("pointerup", finish);
            window.addEventListener("pointercancel", finish);
            endDrag.current = () => {
              window.removeEventListener("pointerup", finish);
              window.removeEventListener("pointercancel", finish);
              endDrag.current = null;
            };
          }}
          onPointerMove={(event) => {
            const d = drag.current;
            if (d.pointer !== event.pointerId) return;
            if (event.buttons === 0) {
              stop();
              return;
            }
            const dx = event.clientX - d.x;
            const dy = event.clientY - d.y;
            if (!d.moved) {
              if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
                stop();
                return;
              }
              if (Math.abs(dx) <= 6) return;
              d.moved = true;
              try {
                event.currentTarget.setPointerCapture(event.pointerId);
              } catch {
                // The pointer is already gone.
              }
            }
            go(valueAt(event.currentTarget, event.clientX));
          }}
          onDragStart={(event) => event.preventDefault()}
        >
          <span aria-hidden className="rl-clock-track" />
          <span aria-hidden className="rl-clock-thumb" />
        </div>
        <p className="rl-clock-read" aria-live="polite">
          {years === 0
            ? "Not yet a year: the bamboo is filling"
            : `${capital(spell(years))} ${years === 1 ? "year" : "years"}, tipped ${times(years)}`}
          {" · "}
          {running.length === 0
            ? "between roles"
            : `running then: ${running.join(", ")}`}
        </p>
      </figcaption>
    </figure>
  );
}

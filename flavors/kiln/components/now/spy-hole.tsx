"use client";

import * as React from "react";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import {
  coneBend,
  heatShare,
  monthLabel,
  writtenBy,
  yearStep,
  type SpyHole as SpyHoleData,
} from "@/flavors/kiln/lib/spy-hole";
import { cn, cssVars } from "@/flavors/kiln/lib/utils";

import { hrefProps } from "@/lib/safe-href";

import { useScrub } from "./use-scrub";

const SIZE = 320;
const PAD_Y = 236;

/**
 * Where each of `n` cones stands across the hole, and how tall it is: 48
 * units apart (a 44 px year button under each at the door's width) up to
 * six; past six they close up and the years wrap in a row beneath.
 */
function layout(n: number) {
  const span = Math.min(240, 48 * Math.max(1, n - 1));
  const height = n > 6 ? 70 : 92;
  return Array.from({ length: n }, (_, i) => ({
    x: n === 1 ? SIZE / 2 : SIZE / 2 - span / 2 + (span * i) / (n - 1),
    height,
  }));
}

/**
 * The kiln's spy hole: the diary's years stand in the pack as pyrometric
 * cones, seen as dark shapes against the glow. Raising the heat walks the
 * diary month by month; each year's cone leans as its entries are written
 * and goes down once its year is out. A native range carries the heat (so
 * keys and a screen reader work as on any slider; a pointer goes through
 * `useScrub`, so a finger's upright swipe scrolls the page), the
 * years under the hole fire straight to a year's end, and Page Up and Page
 * Down step a year. Nothing runs at rest: the cones bend by CSS transition
 * when motion is on and stand at once when it is off.
 */
export function SpyHole({ spy }: { spy: SpyHoleData }) {
  const [heat, setHeat] = React.useState(spy.to);
  const id = React.useId();
  const share = heatShare(spy, heat);
  const written = writtenBy(spy, heat);
  const latest = written.at(-1);
  const down = spy.cones.filter((cone) => coneBend(cone, heat) >= 1).length;
  const spots = layout(spy.cones.length);
  const latestYear = latest ? Math.floor(latest.month / 12) : null;
  const reading = `${monthLabel(heat)}: ${written.length} of ${spy.entries.length} entries written, ${down} of ${spy.cones.length} cones down`;

  // The thumb is 1.25rem wide: the travel starts and ends half of it in.
  const scrub = useScrub(
    (t) => setHeat(spy.from + Math.round(t * (spy.to - spy.from))),
    10
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "PageUp" && e.key !== "PageDown") return;
    e.preventDefault();
    setHeat((h) => yearStep(spy, h, e.key === "PageUp" ? 1 : -1));
  };

  return (
    <figure
      className="spy m-0 grid items-center gap-x-12 gap-y-6 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]"
      style={cssVars({
        "--ember": "1",
        "--flame": String(Math.min(1, Math.max(0, (share - 0.12) / 0.5))),
        "--white": String(Math.min(1, Math.max(0, (share - 0.62) / 0.38))),
      })}
    >
      <div className="spy-door">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden
          focusable="false"
          className="block h-auto w-full"
        >
          <defs>
            <radialGradient id={`${id}-ember`} cx="0.5" cy="0.62" r="0.62">
              <stop offset="0" stopColor="#b3381a" />
              <stop offset="1" stopColor="#3e0d06" />
            </radialGradient>
            <radialGradient id={`${id}-flame`} cx="0.5" cy="0.6" r="0.6">
              <stop offset="0" stopColor="#ffb257" />
              <stop offset="0.7" stopColor="#e2561c" />
              <stop offset="1" stopColor="#7a1d0b" />
            </radialGradient>
            <radialGradient id={`${id}-white`} cx="0.5" cy="0.58" r="0.58">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="0.55" stopColor="#ffd88a" />
              <stop offset="1" stopColor="#f07a2a" />
            </radialGradient>
            <clipPath id={`${id}-hole`}>
              <circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2 - 18} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${id}-hole)`}>
            <rect width={SIZE} height={SIZE} fill={`url(#${id}-ember)`} />
            <rect
              width={SIZE}
              height={SIZE}
              fill={`url(#${id}-flame)`}
              className="spy-flame"
            />
            <rect
              width={SIZE}
              height={SIZE}
              fill={`url(#${id}-white)`}
              className="spy-white"
            />
            {/* The kiln shelf the pack stands on, and the pad of clay. */}
            <rect
              x="0"
              y={PAD_Y + 8}
              width={SIZE}
              height="80"
              className="spy-shelf"
            />
            <rect
              x={(spots[0]?.x ?? SIZE / 2) - 26}
              y={PAD_Y - 2}
              width={
                (spots.at(-1)?.x ?? SIZE / 2) - (spots[0]?.x ?? SIZE / 2) + 52
              }
              height="12"
              rx="5"
              className="spy-pad"
            />
            {spy.cones.map((cone, i) => {
              const spot = spots[i];
              if (!spot) return null;
              return (
                <Cone
                  key={cone.year}
                  x={spot.x}
                  height={spot.height}
                  bend={coneBend(cone, heat)}
                />
              );
            })}
          </g>
          {/* The rim of the hole, a ring of firebrick. */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={SIZE / 2 - 12}
            className="spy-rim"
          />
        </svg>
        <ol
          className={cn("spy-years", spy.cones.length > 6 && "is-row")}
          aria-label="Fire to a year's end"
        >
          {spy.cones.map((cone, i) => {
            const spot = spots[i];
            const bend = coneBend(cone, heat);
            return (
              <li
                key={cone.year}
                style={cssVars({
                  "--x": `${((spot?.x ?? SIZE / 2) / SIZE) * 100}%`,
                })}
              >
                <button
                  type="button"
                  onClick={() =>
                    setHeat(
                      Math.min(spy.to, Math.max(spy.from, cone.year * 12 + 11))
                    )
                  }
                  aria-label={`Fire to the end of ${cone.year}`}
                  aria-pressed={latestYear === cone.year}
                  className={cn("spy-year figures", bend >= 1 && "is-down")}
                >
                  {String(cone.year).slice(2)}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <figcaption className="grid content-start gap-3">
        <label
          htmlFor={`${id}-heat`}
          className="label text-ink"
          data-print="hide"
        >
          Raise the heat
        </label>
        <div data-print="hide" className="heat-host" {...scrub}>
          <input
            id={`${id}-heat`}
            type="range"
            min={spy.from}
            max={spy.to}
            step={1}
            value={heat}
            onChange={(e) => setHeat(Number(e.currentTarget.value))}
            onKeyDown={onKeyDown}
            aria-valuetext={reading}
            aria-describedby={`${id}-keys`}
            className="heat-range"
            style={cssVars({ "--heat": `${share * 100}%` })}
          />
        </div>
        <p id={`${id}-keys`} className="sr-only">
          Page Up and Page Down step a year.
        </p>
        <div aria-live="polite" className="spy-reading">
          <p className="font-display text-[clamp(2rem,1.5rem+1.4vw,3rem)] leading-none font-medium figures">
            {monthLabel(heat)}
          </p>
          <p className="mt-2 label figures">
            {written.length} of {spy.entries.length}{" "}
            {spy.entries.length === 1 ? "entry" : "entries"} written{" "}
            <span aria-hidden>·</span> {down} of {spy.cones.length}{" "}
            {spy.cones.length === 1 ? "cone" : "cones"} down
          </p>
          {latest ? (
            <p className="mt-3 max-w-[46ch] text-lead">
              <span className="hand text-soft">Last written, </span>
              {latest.link ? (
                <a {...hrefProps(latest.link)} className={linkClass}>
                  {latest.text}
                </a>
              ) : (
                latest.text
              )}
            </p>
          ) : (
            <p className="mt-3 text-lead text-soft">
              Nothing written yet; the kiln is still warming.
            </p>
          )}
          {latestYear !== null ? (
            <p className="mt-2 text-sm">
              <a href={`#log-${latestYear}`} className={linkClass}>
                Read {latestYear} in the diary
              </a>
            </p>
          ) : null}
        </div>
      </figcaption>
    </figure>
  );
}

/** A cone seen through the hole: a dark wedge on the pad, bending right from its knee. */
function Cone({
  x,
  height,
  bend,
}: {
  x: number;
  height: number;
  bend: number;
}) {
  const knee = PAD_Y - height * 0.3;
  const tip = PAD_Y - height;
  const w = height * 0.11;
  return (
    <g>
      <path
        d={`M ${x - w * 1.35} ${PAD_Y} L ${x - w} ${knee} L ${x + w} ${knee} L ${x + w * 1.35} ${PAD_Y} Z`}
        className="spy-cone"
      />
      <path
        d={`M ${x - w} ${knee} L ${x - 1} ${tip} L ${x + 1} ${tip} L ${x + w} ${knee} Z`}
        className="spy-cone spy-tip"
        style={{
          transform: `rotate(${(Math.min(1, Math.max(0, bend)) * 98).toFixed(1)}deg)`,
          transformOrigin: `${x + w}px ${knee}px`,
        }}
      />
    </g>
  );
}

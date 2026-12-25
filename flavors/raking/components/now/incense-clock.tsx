"use client";

import * as React from "react";
import { useTrace } from "@/flavors/raking/components/site/use-trace";
import { linkClass } from "@/flavors/raking/components/ui/link-class";
import {
  ASH_H,
  ASH_TALL_H,
  ASH_TOP,
  ASH_W,
  footAt,
  meander,
  nearestShare,
  pointAt,
  sharesOf,
  stopAt,
  type Trail,
} from "@/flavors/raking/lib/incense";
import { cn } from "@/flavors/raking/lib/utils";

import { hrefProps } from "@/lib/safe-href";

export type IncenseEntry = {
  id: string;
  /** `YYYY-MM-DD`. */
  date: string;
  /** "Sep 25, 2026". */
  when: string;
  /** "Site", "Work". */
  kind: string;
  text: string;
  link?: string | undefined;
};

/**
 * The garden diary as an incense clock (kodokei): one trail of incense
 * laid back and forth through a box of pressed ash, from the first entry
 * to the page's date, with a tag standing at each entry's place. Carry
 * the ember along the trail (press it, drag it, or a finger's sideways
 * draw) or step it from tag to tag with the arrow keys, Page Up and
 * Down (three tags), Home and End: the
 * trail behind it is ash, and the entry it last burnt past is read under
 * the box. It rests at the present, the whole trail burnt, so the still
 * clock (no script, motion off) reads what is in hand now. Nothing moves
 * at rest.
 */
export function IncenseClock({
  entries,
  to,
  toLabel,
  inHand,
  className,
}: {
  /** The diary, oldest first. */
  entries: readonly IncenseEntry[];
  /** The page's date, `YYYY-MM-DD`: the trail's far end. */
  to: string;
  /** The same date, as the page shows it. */
  toLabel: string;
  /** "Three things": what the rail above holds. */
  inHand: string;
  className?: string;
}) {
  const wide = React.useMemo(() => meander(4, ASH_W, ASH_H, 40, ASH_TOP), []);
  const tall = React.useMemo(
    () => meander(7, ASH_W, ASH_TALL_H, 40, ASH_TOP + 18),
    []
  );
  const first = entries[0];
  const end = first && first.date > to ? first.date : to;
  const shares = React.useMemo(
    () =>
      first
        ? sharesOf(
            entries.map((e) => e.date),
            first.date,
            end
          )
        : [],
    [entries, first, end]
  );
  // Every entry is a stop, and the present is the last.
  const stops = React.useMemo(() => [...shares, 1], [shares]);
  const last = stops.length - 1;
  const [state, setState] = React.useState({ t: 1, stop: last });
  const go = (stop: number) => {
    const s = Math.max(0, Math.min(last, stop));
    setState({ t: stops[s] ?? 1, stop: s });
  };
  const trace = useTrace((fx, fy, host) => {
    // The box is drawn tall on a narrow screen: read the trail it shows.
    const box = host.getBoundingClientRect();
    const isTall = box.height / Math.max(1, box.width) > 0.6;
    const trail = isTall ? tall : wide;
    const h = isTall ? ASH_TALL_H : ASH_H;
    const x = fx * ASH_W;
    const y = fy * h;
    const sx = box.width / ASH_W;
    const sy = box.height / h;
    const t = footAt(trail, stops, x, y, sx, sy) ?? nearestShare(trail, x, y);
    setState({ t, stop: stopAt(stops, t) });
  });
  if (!first) return null;

  const reading = entries[state.stop];
  const valueText = reading
    ? `${reading.when}, ${reading.kind}: ${reading.text}`
    : `Now, ${toLabel}: ${inHand} in hand`;

  return (
    <figure data-print="hide" className={cn("rl-incense", className)}>
      <div
        role="slider"
        tabIndex={0}
        aria-label="The ember on the incense trail"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={state.stop}
        aria-valuetext={valueText}
        className="rl-incense-box"
        {...trace}
        onKeyDown={(event) => {
          const step: Record<string, number> = {
            ArrowRight: 1,
            ArrowUp: 1,
            ArrowLeft: -1,
            ArrowDown: -1,
            // Page Up and Down move three tags, as a slider does a larger step.
            PageUp: 3,
            PageDown: -3,
          };
          const d = step[event.key];
          if (d !== undefined) {
            event.preventDefault();
            // From between two tags, a step back lands on the tag behind.
            const behind = state.t > (stops[state.stop] ?? 0) + 1e-6;
            go(d < 0 && behind ? state.stop + d + 1 : state.stop + d);
          } else if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            go(event.key === "Home" ? 0 : last);
          }
        }}
      >
        <Ash
          trail={wide}
          h={ASH_H}
          className="is-wide"
          k={1}
          t={state.t}
          stop={state.stop}
          shares={shares}
          entries={entries}
        />
        <Ash
          trail={tall}
          h={ASH_TALL_H}
          className="is-tall"
          k={1.5}
          t={state.t}
          stop={state.stop}
          shares={shares}
          entries={entries}
        />
      </div>
      <figcaption className="rl-incense-cap">
        {/* Every stop's reading shares one cell, so nothing below moves. */}
        <div className="rl-incense-reads">
          {entries.map((entry, i) => (
            <div
              key={entry.id}
              className="rl-incense-read"
              data-at={i === state.stop ? "" : undefined}
            >
              <p className="label figures">
                {entry.when} · {entry.kind}
              </p>
              <p className="mt-2 text-lead">
                {entry.link ? (
                  <a {...hrefProps(entry.link)} className={linkClass}>
                    {entry.text}
                  </a>
                ) : (
                  entry.text
                )}
              </p>
            </div>
          ))}
          <div
            className="rl-incense-read"
            data-at={state.stop === last ? "" : undefined}
          >
            <p className="label figures">Now · {toLabel}</p>
            <p className="mt-2 text-lead">
              Burnt down to the present: {inHand} in hand,{" "}
              <a href="#hand-heading" className={linkClass}>
                hung on the rail above
              </a>
              .
            </p>
          </div>
        </div>
      </figcaption>
    </figure>
  );
}

/** One drawing of the ash box and its trail, at one shape. */
function Ash({
  trail,
  h,
  className,
  k,
  t,
  stop,
  shares,
  entries,
}: {
  trail: Trail;
  h: number;
  className: string;
  /** How large the tags and the ember are drawn, for the tall box. */
  k: number;
  t: number;
  stop: number;
  shares: readonly number[];
  entries: readonly IncenseEntry[];
}) {
  const pattern = React.useId();
  const ember = pointAt(trail, t);
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${ASH_W} ${h}`}
      className={cn("rl-incense-art", className)}
    >
      <defs>
        {/* The ash pressed in fine lines with a spatula, as in a censer. */}
        <pattern
          id={pattern}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-24)"
        >
          <path d="M0 3.5H7" className="rl-incense-press" />
        </pattern>
      </defs>
      <rect width={ASH_W} height={h} rx="8" className="rl-incense-frame" />
      <rect
        x="12"
        y="12"
        width={ASH_W - 24}
        height={h - 24}
        rx="3"
        className="rl-incense-ash"
      />
      <rect
        x="12"
        y="12"
        width={ASH_W - 24}
        height={h - 24}
        rx="3"
        fill={`url(#${pattern})`}
      />
      <path d={trail.d} className="rl-incense-powder" />
      <path
        d={trail.d}
        pathLength={1000}
        strokeDasharray={`${(t * 1000).toFixed(2)} 1001`}
        className="rl-incense-burnt"
      />
      {shares.map((s, i) => {
        const p = pointAt(trail, s);
        const entry = entries[i];
        const prev = entries[i - 1];
        const year = entry?.date.slice(0, 4);
        const newYear = !prev || prev.date.slice(0, 4) !== year;
        return (
          <g
            key={entry?.id ?? i}
            className="rl-incense-tag"
            data-at={i === stop ? "" : undefined}
            data-burnt={s <= t + 1e-6 ? "" : undefined}
          >
            <path d={`M${p.x.toFixed(1)} ${p.y.toFixed(1)}v${-15 * k}`} />
            <rect
              x={p.x - 3.5 * k}
              y={p.y - 25 * k}
              width={7 * k}
              height={11 * k}
              rx="1"
            />
            {newYear ? (
              <text x={p.x} y={p.y - 30 * k} textAnchor="middle">
                {year}
              </text>
            ) : null}
          </g>
        );
      })}
      <circle
        cx={ember.x}
        cy={ember.y}
        r={11 * k}
        className="rl-incense-glow"
      />
      <circle
        cx={ember.x}
        cy={ember.y}
        r={4.5 * k}
        className="rl-incense-ember"
      />
      <path
        d={`M${ember.x.toFixed(1)} ${(ember.y - 6).toFixed(1)}c-6 -10 6 -16 0 -26s-7 -16 2 -26`}
        className="rl-incense-smoke"
      />
    </svg>
  );
}

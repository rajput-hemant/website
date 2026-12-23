"use client";

import * as React from "react";
import {
  BISQUE,
  coneFor,
  holdAt,
  monthAt,
  ROOM,
  type FiringCurve,
} from "@/flavors/kiln/lib/firing-curve";
import { cn } from "@/flavors/kiln/lib/utils";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const monthName = (m: number) =>
  `${MONTHS[((m % 12) + 12) % 12] ?? ""} ${Math.floor(m / 12)}`;
const shortMonth = (m: number) =>
  `${(MONTHS[((m % 12) + 12) % 12] ?? "").slice(0, 3)} ${Math.floor(m / 12)}`;

/** The chart's paper, in SVG units. */
const W = 1000;
const H = 430;
const LEFT = 64;
const RIGHT = 892;
const TOP = 26;
const FLOOR = 370;
const MAX_T = 1400;
const y = (t: number) => FLOOR - (t / MAX_T) * (FLOOR - TOP);
/** A finger's travel before its move counts as a sideways read or a scroll. */
const SLOP = 8;

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;

export type ChartRole = { company: string; title: string; n: number };

/**
 * The firing curve as a pyrometer chart: the bisque (schooling) on the left
 * of a break, the glaze firing (the working years) after it, every month a
 * column. Drag across the paper, or use the arrow keys on the reading, to
 * read the kiln at any month: its heat, its cone and the roles inside.
 */
export function FiringChart({
  curve,
  roles,
  schools,
  className,
}: {
  curve: FiringCurve;
  roles: Record<string, ChartRole>;
  /** "Matriculation, 2018", in order. */
  schools: string[];
  className?: string;
}) {
  const { bisque, holds, from, to } = curve;
  const glazeLeft = bisque ? 300 : LEFT;
  const months = Math.max(1, to - from);
  const gx = (m: number) =>
    glazeLeft + ((m - from) / months) * (RIGHT - glazeLeft);
  const bx = (m: number) =>
    bisque
      ? LEFT +
        ((m - bisque.from) / Math.max(1, bisque.to - bisque.from)) *
          (250 - LEFT)
      : LEFT;
  const ramp = Math.min(8, ((RIGHT - glazeLeft) / months) * 0.35);

  const last = Math.max(from, to - 1);
  const [month, setMonth] = React.useState(last);
  /**
   * The press being read. A mouse or pen reads from the press on; a finger
   * reads only once its move is mostly sideways, or on a tap, so a vertical
   * swipe over the chart scrolls the page and leaves the reading alone.
   */
  const press = React.useRef<{
    id: number;
    x: number;
    y: number;
    reading: boolean;
  } | null>(null);
  // Absolute: the month under the pointer, through the chart's own scale.
  // Keys stay on the native range below.
  const read = (e: React.PointerEvent<HTMLDivElement>) => {
    const paper = e.currentTarget.firstElementChild ?? e.currentTarget;
    const box = paper.getBoundingClientRect();
    if (!(box.width > 0)) return;
    const x = ((e.clientX - box.left) / box.width) * W;
    setMonth(monthAt(x, glazeLeft, RIGHT, from, to));
  };
  const hold = holdAt(curve, month);
  const inKiln = (hold?.roles ?? []).flatMap((id) => {
    const role = roles[id];
    return role ? [{ id, ...role }] : [];
  });
  const temp = hold?.temp ?? ROOM;
  const cone = coneFor(temp);
  const reading = `${monthName(month)}: ${temp} degrees${cone ? `, ${cone}` : ""}, ${inKiln.length} ${inKiln.length === 1 ? "role" : "roles"} in the kiln`;

  // The glaze firing's trace: up from the room, ramps between holds.
  let glaze = `M ${gx(from).toFixed(1)} ${y(ROOM).toFixed(1)}`;
  holds.forEach((h, i) => {
    const a = gx(h.from);
    const b = gx(h.to);
    glaze += ` L ${(a + (i === 0 ? ramp * 1.6 : ramp)).toFixed(1)} ${y(h.temp).toFixed(1)}`;
    glaze += ` L ${(b - ramp).toFixed(1)} ${y(h.temp).toFixed(1)}`;
  });
  const lastHold = holds[holds.length - 1];
  const still = lastHold ? lastHold.roles.length > 0 : false;
  if (lastHold) {
    glaze += still
      ? ` L ${gx(lastHold.to).toFixed(1)} ${y(lastHold.temp).toFixed(1)}`
      : ` L ${gx(lastHold.to).toFixed(1)} ${y(ROOM).toFixed(1)}`;
  }
  const bisquePath = bisque
    ? `M ${bx(bisque.from)} ${y(ROOM)} L ${bx(bisque.from) + 14} ${y(BISQUE)} L ${250 - 14} ${y(BISQUE)} L 250 ${y(420)}`
    : "";

  const years: number[] = [];
  for (let m = Math.ceil(from / 12) * 12; m < to; m += 12) years.push(m);
  const cursor = gx(month + 0.5);

  /*
   * On a narrow chart the paper's own labels would shrink with it (13 units
   * of a 1000-unit sheet is under 5px on a phone), so there the labels are
   * HTML over the paper at a readable size, fewer of them: three heats
   * inside the plot and the years under it. The cones' names go with the
   * reading below.
   */
  const narrow: {
    key: string;
    x: number;
    y: number;
    text: string;
    under?: boolean;
  }[] = [
    ...[400, 800, 1200].map((t) => ({
      key: `t${t}`,
      x: LEFT + 4,
      y: y(t) - 2,
      text: t === 1200 ? `${t} °C` : String(t),
    })),
    ...years.map((m) => ({
      key: `y${m}`,
      x: gx(m) + 3,
      y: FLOOR + 8,
      text: String(Math.floor(m / 12)),
      under: true,
    })),
    ...(bisque
      ? [
          {
            key: "bisque",
            x: LEFT + 3,
            y: FLOOR + 8,
            text: String(Math.floor(bisque.from / 12)),
            under: true,
          },
        ]
      : []),
  ];

  return (
    <figure className={cn("m-0", className)}>
      <div
        aria-hidden
        className="pyrometer relative cursor-ew-resize touch-pan-y select-none"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          const touch = e.pointerType === "touch";
          press.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            reading: !touch,
          };
          // A finger may be starting a scroll: the browser keeps it until
          // the move proves sideways.
          if (!touch) {
            e.currentTarget.setPointerCapture(e.pointerId);
            read(e);
          }
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p || p.id !== e.pointerId) return;
          // Nothing held: the release was lost, so the read is over.
          if (e.buttons === 0) {
            press.current = null;
            return;
          }
          if (!p.reading) {
            const dx = Math.abs(e.clientX - p.x);
            const dy = Math.abs(e.clientY - p.y);
            if (dy > SLOP && dy >= dx) {
              press.current = null;
              return;
            }
            if (dx <= SLOP || dx < dy) return;
            p.reading = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          read(e);
        }}
        onPointerUp={(e) => {
          const p = press.current;
          press.current = null;
          if (!p || p.id !== e.pointerId) return;
          const tap = Math.hypot(e.clientX - p.x, e.clientY - p.y) <= SLOP;
          if (p.reading || tap) read(e);
        }}
        onPointerCancel={() => {
          press.current = null;
        }}
        onLostPointerCapture={() => {
          press.current = null;
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          focusable="false"
        >
          {/* Chart paper: a fine grid every 100 °C, a strong line every 500. */}
          {Array.from({ length: 15 }, (_, i) => i * 100).map((t) => (
            <g key={t}>
              <line
                x1={LEFT}
                x2={RIGHT}
                y1={y(t)}
                y2={y(t)}
                className={t % 500 === 0 ? "stroke-line-strong" : "stroke-line"}
                strokeWidth="1"
              />
              {t % 200 === 0 ? (
                <text
                  x={LEFT - 10}
                  y={y(t) + 4}
                  textAnchor="end"
                  className="chart-label"
                >
                  {t}
                </text>
              ) : null}
            </g>
          ))}
          <text
            x={LEFT - 10}
            y={TOP - 10}
            textAnchor="end"
            className="chart-label"
          >
            °C
          </text>
          {[
            ["Cone 10", 1285],
            ["Cone 6", 1222],
            ["Cone 04", 1060],
          ].map(([label, t]) => (
            <g key={label}>
              <line
                x1={RIGHT}
                x2={RIGHT + 8}
                y1={y(Number(t))}
                y2={y(Number(t))}
                className="stroke-faint"
              />
              <text x={RIGHT + 12} y={y(Number(t)) + 4} className="chart-label">
                {label}
              </text>
            </g>
          ))}
          {years.map((m) => (
            <g key={m}>
              <line
                x1={gx(m)}
                x2={gx(m)}
                y1={TOP}
                y2={FLOOR}
                className="stroke-line"
                strokeDasharray="2 4"
              />
              <text x={gx(m) + 4} y={FLOOR + 20} className="chart-label">
                {Math.floor(m / 12)}
              </text>
            </g>
          ))}
          {from % 12 !== 0 ? (
            <text x={gx(from) + 4} y={FLOOR + 20} className="chart-label">
              {shortMonth(from)}
            </text>
          ) : null}
          {bisque ? (
            <g>
              <path d={bisquePath} className="chart-trace chart-bisque" />
              <text x={LEFT + 4} y={FLOOR + 20} className="chart-label">
                {Math.floor(bisque.from / 12)}
              </text>
              <text
                x={(LEFT + 250) / 2}
                y={y(BISQUE) - 12}
                textAnchor="middle"
                className="chart-note"
              >
                Bisque, the schooling
              </text>
              {/* The break in the paper between the two firings. */}
              <path
                d={`M 262 ${FLOOR + 8} l 8 -16 M 274 ${FLOOR + 8} l 8 -16`}
                className="stroke-faint"
                strokeWidth="1.5"
              />
            </g>
          ) : null}
          <path d={glaze} className="chart-trace" />
          {/* A cone set in the kiln as each role began. */}
          {Object.entries(roles)
            .flatMap(([id, role]) => {
              const start = curve.holds.find((h) => h.roles.includes(id))?.from;
              return start === undefined ? [] : [{ id, role, start }];
            })
            .sort((a, b) => a.start - b.start || a.role.n - b.role.n)
            .reduce<{ id: string; n: number; x: number }[]>(
              (placed, { id, role, start }) => {
                // Cones set close together stand side by side, 16 apart.
                const prev = placed[placed.length - 1];
                // The first stands clear of the trace's climb from the floor.
                const x = Math.max(
                  gx(start) + 2,
                  gx(from) + ramp * 1.6 + 9,
                  prev ? prev.x + 16 : -Infinity
                );
                placed.push({ id, n: role.n, x });
                return placed;
              },
              []
            )
            .map(({ id, n, x }) => {
              return (
                <g key={id}>
                  <path
                    d={`M ${x - 5} ${FLOOR} L ${x} ${FLOOR - 16} L ${x + 5} ${FLOOR} Z`}
                    className="chart-cone"
                  />
                  <text
                    x={x}
                    y={FLOOR - 21}
                    textAnchor="middle"
                    className="chart-cone-n"
                  >
                    {String(n).padStart(2, "0")}
                  </text>
                </g>
              );
            })}
          <line
            x1={cursor}
            x2={cursor}
            y1={TOP}
            y2={FLOOR}
            className="chart-cursor"
          />
          <circle cx={cursor} cy={y(temp)} r="6" className="chart-dot" />
          <line
            x1={LEFT}
            x2={RIGHT}
            y1={FLOOR}
            y2={FLOOR}
            className="stroke-ink"
            strokeWidth="1.25"
          />
        </svg>
        <div className="chart-axis">
          {narrow.map((label) => (
            <span
              key={label.key}
              data-under={label.under ? "" : undefined}
              style={{ left: pct(label.x, W), top: pct(label.y, H) }}
            >
              {label.text}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="mt-4 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div>
          <label
            className="label text-ink"
            htmlFor="pyrometer"
            data-print="hide"
          >
            Read the pyrometer
          </label>
          <input
            data-print="hide"
            id="pyrometer"
            type="range"
            min={from}
            max={last}
            step={1}
            value={month}
            onChange={(e) => setMonth(Number(e.currentTarget.value))}
            aria-valuetext={reading}
            className="wire-range mt-1"
          />
          <p className="mt-2 font-display text-[clamp(1.75rem,1.4rem+1vw,2.5rem)] leading-none font-medium figures">
            {temp} °C
            {cone ? <span className="ml-3 label">{cone}</span> : null}
          </p>
          <p className="mt-1 text-soft">{monthName(month)}</p>
        </div>
        <div aria-live="polite">
          <p className="label">
            In the kiln, {inKiln.length}{" "}
            {inKiln.length === 1 ? "firing" : "firings"}
          </p>
          <ul className="mt-2 grid gap-1">
            {inKiln.map((role) => (
              <li
                key={role.id}
                className="flex flex-wrap items-baseline gap-x-2"
              >
                <span className="label figures">
                  {String(role.n).padStart(2, "0")}
                </span>
                <span className="font-display text-[1.25rem] leading-tight font-semibold">
                  {role.company}
                </span>
                <span className="text-sm text-soft">{role.title}</span>
              </li>
            ))}
          </ul>
          {schools.length > 0 ? (
            <p className="mt-3 text-sm text-soft">
              Before it, the bisque: {schools.join("; ")}.
            </p>
          ) : null}
        </div>
      </figcaption>
    </figure>
  );
}

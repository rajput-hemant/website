"use client";

import * as React from "react";
import {
  cellsOf,
  READER_WIDTH,
  SEGMENTS,
  yearTicks,
  type Segment,
} from "@/flavors/device/lib/segments";
import { unitSound } from "@/flavors/device/lib/sound/voices";
import { cn, cssVars } from "@/flavors/device/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

export type FlashEntry = {
  id: string;
  address: string;
  year: string;
  /** "2026.11.03 WORK", as the segments spell it. */
  line: string;
  date: string;
  category: string;
  text: string;
};

/** Each segment as a stroke in a 40 by 64 cell. */
const STROKES: Record<Segment, readonly [number, number, number, number]> = {
  a: [9, 4, 31, 4],
  b: [35, 8, 35, 28],
  c: [35, 36, 35, 56],
  d: [9, 60, 31, 60],
  e: [5, 36, 5, 56],
  f: [5, 8, 5, 28],
  g: [9, 32, 17, 32],
  w: [23, 32, 31, 32],
  h: [10, 9, 17, 26],
  i: [20, 9, 20, 27],
  j: [30, 9, 23, 26],
  k: [17, 38, 10, 55],
  l: [20, 37, 20, 55],
  m: [23, 38, 30, 55],
};
const PITCH = 46;
/** The code's four cells take the signal colour; the date is the dots' warm white. */
const CODE_FROM = READER_WIDTH - 4;

function Segments({ line }: { line: string }) {
  const cells = cellsOf(line, READER_WIDTH);
  return (
    <svg
      aria-hidden
      viewBox={`-4 -2 ${READER_WIDTH * PITCH + 4} 68`}
      className="block h-auto w-full"
    >
      <g transform="skewX(-7) translate(8 0)">
        {cells.map((cell, i) => {
          const lit = new Set(cell.segments);
          return (
            <g
              key={i}
              transform={`translate(${i * PITCH} 0)`}
              className="flash-cell"
              data-code={i >= CODE_FROM ? "" : undefined}
              style={cssVars({ "--i": String(i) })}
            >
              {SEGMENTS.map((s) => {
                const [x1, y1, x2, y2] = STROKES[s];
                return (
                  <line
                    key={s}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    className="flash-seg"
                    data-on={lit.has(s) ? "" : undefined}
                  />
                );
              })}
              <circle
                cx={40}
                cy={60}
                r={2.6}
                className="flash-dot"
                data-on={cell.dot ? "" : undefined}
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/**
 * The flash reader: the change log on a fourteen-segment display. A native
 * range input holds the address (arrows step an entry, Page keys a few,
 * Home and End the ends); the track under the display drags 1:1 and takes a
 * click, a finger's vertical swipe still scrolls. The display spells the
 * entry's date and category, the line under it reads the entry, and the
 * log below marks the row being read. Segments change with a short sweep,
 * left to right, in CSS: nothing runs once they have changed.
 */
export function FlashReader({ entries }: { entries: readonly FlashEntry[] }) {
  const id = React.useId();
  const last = entries.length - 1;
  const [track, setTrack] = React.useState<HTMLElement | null>(null);
  const [span, setSpan] = React.useState(400);
  React.useEffect(() => {
    if (!track) return;
    const measure = () => setSpan(Math.max(1, track.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [track]);

  const { value, fraction, dragging, setValue, surfaceRef, inputProps } =
    useDragValue({
      min: 0,
      max: Math.max(1, last),
      step: 1,
      defaultValue: 0,
      span,
      onChange: () => unitSound("sweep"),
    });
  const at = Math.min(last, Math.max(0, value));
  const entry = entries[at];

  // The row being read in the log below lights up; only one at a time.
  React.useEffect(() => {
    if (!entry) return;
    const row = document.getElementById(`entry-${entry.id}`);
    row?.setAttribute("data-flash", "");
    return () => row?.removeAttribute("data-flash");
  }, [entry]);

  const pressAt = React.useRef<{ x: number; y: number } | null>(null);
  const jump = (e: React.MouseEvent) => {
    const from = pressAt.current;
    pressAt.current = null;
    if (!track || !from || last < 1) return;
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) return;
    const r = track.getBoundingClientRect();
    if (r.width <= 0) return;
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setValue(Math.round(x * last));
  };

  if (!entry) return null;
  // Narrow tracks print two-digit years, so their labels need less room.
  const years = yearTicks(
    entries.flatMap((e, i) =>
      i === 0 || entries[i - 1]?.year !== e.year ? [{ year: e.year, i }] : []
    ),
    last,
    span,
    span < 480 ? 34 : 44
  );
  const step = (delta: number) =>
    setValue(Math.min(last, Math.max(0, at + delta)));

  return (
    <div
      data-print="hide"
      data-flash-reader
      className="glass relative mt-6 mb-6 overflow-hidden rounded-[14px] p-4 sm:p-6"
    >
      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <p className="mb-3 flex items-center justify-between font-mono text-label tracking-[0.08em] text-dot/70 uppercase">
            <span className="flex items-center gap-2.5">
              <span aria-hidden className="led" data-on="" />
              Flash reader
            </span>
            <span className="text-dot">
              {entry.address}
              <span className="text-dot/60"> / {entries.length} entries</span>
            </span>
          </p>
          <div className="rounded-[8px] bg-black/40 px-3 py-4 shadow-[inset_0_2px_10px_rgb(0_0_0/0.6)] sm:px-5">
            <Segments line={entry.line} />
          </div>
        </div>
        <div className="grid gap-4">
          {/* Every entry shares one cell, so the longest sets the height and
              the keys and track below never move. */}
          <div className="grid">
            {entries.map((e, i) => (
              <p
                key={e.id}
                className={cn(
                  "col-start-1 row-start-1 text-dot",
                  i !== at && "invisible"
                )}
                data-flash-text={i === at ? "" : undefined}
              >
                <span className="font-mono text-label tracking-[0.06em] text-dot/70 uppercase">
                  {e.date}, {e.category}
                </span>
                <br />
                <span className="text-lead">{e.text}</span>
              </p>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={at === 0}
              className="hw-key h-11 min-w-11 px-3 font-mono text-label text-ink uppercase disabled:opacity-50"
            >
              <span aria-hidden>{"<"} </span>Newer
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={at === last}
              className="hw-key h-11 min-w-11 px-3 font-mono text-label text-ink uppercase disabled:opacity-50"
            >
              Older<span aria-hidden> {">"}</span>
            </button>
            <a
              href={`#entry-${entry.id}`}
              className="ml-auto inline-flex h-11 items-center px-1 font-mono text-label tracking-[0.06em] text-dot uppercase underline decoration-dot/40 underline-offset-[0.25em] fine:hover:decoration-signal"
            >
              Read in the log
            </a>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <label
          htmlFor={id}
          className="flex justify-between font-mono text-label tracking-[0.06em] text-dot/70 uppercase"
        >
          <span>Address, newest</span>
          <span>oldest</span>
        </label>
        <div className="relative mt-1">
          <input
            id={id}
            {...inputProps}
            type="range"
            aria-valuetext={`${entry.address}, ${entry.date}, ${entry.category}: ${entry.text}`}
            className="peer sr-only"
          />
          <div
            ref={(el) => {
              surfaceRef(el);
              setTrack(el);
            }}
            aria-hidden
            onPointerDown={(e) => {
              pressAt.current = { x: e.clientX, y: e.clientY };
            }}
            onClick={jump}
            data-dragging={dragging ? "" : undefined}
            className="flash-track relative h-14 cursor-grab touch-pan-y rounded-[8px] select-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-focus active:cursor-grabbing"
          >
            <span className="absolute inset-x-0 top-1/2 h-px bg-dot/25" />
            {entries.map((e, i) => (
              <span
                key={e.id}
                className={cn(
                  "absolute top-1/2 h-3 w-px -translate-y-1/2 bg-dot/40",
                  i === at && "bg-signal"
                )}
                style={{ left: `${last > 0 ? (i / last) * 100 : 0}%` }}
              />
            ))}
            {years.map((y) => (
              <span
                key={y.year}
                className={cn(
                  "absolute bottom-0 font-mono text-[0.6875rem] leading-none text-dot/60",
                  y.i === 0
                    ? "translate-x-0"
                    : y.i === last
                      ? "-translate-x-full"
                      : "-translate-x-1/2"
                )}
                style={{
                  left: `${last > 0 ? (y.i / last) * 100 : 0}%`,
                }}
              >
                <span className="sm:hidden">&rsquo;{y.year.slice(2)}</span>
                <span className="max-sm:hidden">{y.year}</span>
              </span>
            ))}
            <span
              className="flash-cap absolute top-1/2 h-7 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[3px] bg-dot shadow-[0_0_0_3px_rgb(255_79_0/0.35)]"
              style={{ left: `${fraction * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

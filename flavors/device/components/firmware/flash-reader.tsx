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

import type { ReaderUnitData } from "./reader-unit";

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
/** CSS px of drag per detent: the unit's own dial's (`DETENT_PX`). */
const DETENT = 26;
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
export function FlashReader({
  entries,
  unit,
}: {
  entries: readonly FlashEntry[];
  /** The unit the reader belongs to: its still drawing, and a frame per entry. */
  unit?: { data: ReaderUnitData; drawing: React.ReactNode };
}) {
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
      <div
        className={cn(
          "grid gap-x-8 gap-y-5 lg:items-center",
          unit
            ? "lg:grid-cols-[minmax(0,12rem)_minmax(0,1.35fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,14rem)_minmax(0,1.35fr)_minmax(0,1fr)]"
            : "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
        )}
      >
        {unit ? (
          <UnitFace
            data={unit.data}
            drawing={unit.drawing}
            at={at}
            onStep={(to) => setValue(Math.min(last, Math.max(0, to)))}
          />
        ) : null}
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

/**
 * The unit the reader belongs to, drawn: while the reader reads, its
 * display spells the entry's address in its own capitals, with the entry's
 * number and its place on the index strip, and its dial points at it. The
 * dial turns the reader: a sideways drag over it steps one entry a detent
 * (a finger heading up or down scrolls the page), and a press steps one
 * older, round to the newest after the last. Decorative for assistive technology: the range below holds the
 * address, and the keys beside it step it.
 */
function UnitFace({
  data,
  drawing,
  at,
  onStep,
}: {
  data: ReaderUnitData;
  drawing: React.ReactNode;
  at: number;
  onStep: (to: number) => void;
}) {
  const frame = data.frames[at];
  const end = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => end.current?.(), []);
  if (!frame) return null;
  const [a, b] = frame.dial;
  return (
    <div
      aria-hidden
      data-reader-unit
      className="relative mx-auto w-full max-w-[11rem] touch-pan-y touch-pinch-zoom lg:max-w-none"
    >
      {drawing}
      <svg
        viewBox={`0 0 ${data.width} ${data.height}`}
        focusable="false"
        className="poster pointer-events-none absolute inset-0 size-full"
      >
        <g transform={data.display}>
          <path d={frame.on} className="dot-on" />
          <path d={frame.signal} className="dot-signal" />
        </g>
        <line
          data-reader-hand
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          className="stroke-signal"
          strokeWidth={5}
          strokeLinecap="round"
        />
        <circle
          data-reader-dial
          cx={data.hub.x}
          cy={data.hub.y}
          r={Math.max(data.reach * 1.8, 72)}
          fill="transparent"
          className="pointer-events-auto cursor-grab touch-pan-y select-none"
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            end.current?.();
            const target = e.currentTarget;
            const pointer = e.pointerId;
            const touch = e.pointerType === "touch";
            const x0 = e.clientX;
            const y0 = e.clientY;
            const from = at;
            let moved = false;
            const move = (ev: PointerEvent) => {
              if (ev.pointerId !== pointer) return;
              if (ev.buttons === 0) {
                finish(ev, false);
                return;
              }
              const dx = ev.clientX - x0;
              const dy = ev.clientY - y0;
              if (!moved) {
                // Heading up or down: the page's scroll, not a turn.
                if (touch && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
                  finish(ev, false);
                  return;
                }
                if (Math.abs(dx) < 6) return;
                moved = true;
                try {
                  target.setPointerCapture(pointer);
                } catch {
                  // The pointer is already gone.
                }
              }
              onStep(from + Math.trunc(dx / DETENT));
            };
            const finish = (ev: PointerEvent, up = ev.type === "pointerup") => {
              if (ev.pointerId !== pointer) return;
              // A press at the oldest entry comes round to the newest.
              if (up && !moved) onStep((from + 1) % data.frames.length);
              end.current?.();
            };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", finish);
            window.addEventListener("pointercancel", finish);
            end.current = () => {
              window.removeEventListener("pointermove", move);
              window.removeEventListener("pointerup", finish);
              window.removeEventListener("pointercancel", finish);
              end.current = null;
            };
          }}
        />
      </svg>
    </div>
  );
}

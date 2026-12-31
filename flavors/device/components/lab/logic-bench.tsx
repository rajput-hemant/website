"use client";

import * as React from "react";
import Link from "next/link";
import {
  BENCH_AXES,
  BENCH_TOP,
  benchPoint,
  type BenchFrame,
} from "@/flavors/device/lib/bench";
import { COLS, ROWS } from "@/flavors/device/lib/display";
import { pad2 } from "@/flavors/device/lib/product";
import { unitSound } from "@/flavors/device/lib/sound/unit";
import { cn } from "@/flavors/device/lib/utils";

export type BenchBoard = {
  slug: string;
  title: string;
  description: string;
  status: string;
  live: boolean;
  year: number;
  tags: readonly string[];
  /** Its still poster, shown on the bench's screen while it is seated. */
  poster: React.ReactNode;
};

/** The logic board's plan, in drawing units: x along it, y toward the front. */
const BOARD = { w: 560, h: 200 };
/** The board's thickness, and a daughterboard's. */
const T = 10;
const CARD_T = 5;
const GLASS = { x: 150, y: 100, w: 240, h: 72 };
const CHIP = { x: 40, y: 96, w: 78, h: 78 };
/** The slots run along the board's back edge; the boards stand up out of them. */
const SLOT_Y = 30;
const CARD_H = 140;
/** How far a pulled board stands up out of its slot. */
const PULL = 26;
const DOT = (GLASS.w - 6) / COLS;
/** A daughterboard's face: its own flat drawing, stood up on the slot's line. */
const FACE = (x: number, y: number) =>
  `matrix(${BENCH_AXES.x[0]} ${BENCH_AXES.x[1]} 0 1 ${x} ${y})`;
const at = (x: number, y: number, z = 0) => benchPoint(x, y, z).join(",");

/** A board's title as the unit letters it: words grouped to the card. */
function titleLines(title: string, room: number) {
  const lines: string[] = [];
  for (const word of title.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + word.length < room)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/**
 * The lab's bench, drawn in the unit's own three-quarter view: the unit's
 * logic board lying on the mat, its chip, traces and display on top, and
 * along its back edge a row of slots, each prototype a daughterboard
 * standing up out of one (the spare slots stand empty, so the bench reads
 * as a bench with one board on it). Press a board to seat it (pressed
 * fully home, its fingers in the slot) and the logic board powers it: its
 * LED lights if it is live, its trace and the display's light, the display
 * spells its name in the unit's own capitals, and beside the board its
 * screen shows the prototype's poster over its description, its tags read
 * as test points and the way into it. Press it again to pull it: the
 * display falls to the flat line of no signal and the screen goes dark.
 * One board is powered at a time. Each board is a real toggle
 * (`aria-pressed`); everything moves in CSS and settles, so nothing runs at
 * rest.
 */
export function LogicBench({
  boards,
  frames,
  slots,
}: {
  boards: readonly BenchBoard[];
  /** The display for each board seated, then for none. */
  frames: readonly BenchFrame[];
  /** Every slot on the board, in plan units: one per board, then spares. */
  slots: readonly { x: number; w: number }[];
}) {
  const [seated, setSeated] = React.useState<number | null>(0);
  const [read, setRead] = React.useState(0);
  const [hover, setHover] = React.useState<number | null>(null);
  const [focus, setFocus] = React.useState<number | null>(null);
  const board = boards[read];
  const frame = frames[seated ?? boards.length];
  if (!board || !frame) return null;
  const powered = seated !== null;
  const on = seated === read;
  const toggle = (i: number) => {
    unitSound(seated === i ? "key" : "boot");
    setRead(i);
    setSeated((s) => (s === i ? null : i));
  };

  // The drawing's extent: the board and its edge, and every board pulled.
  const pts = [
    benchPoint(0, 0),
    benchPoint(BOARD.w, 0),
    benchPoint(0, BOARD.h, -T),
    benchPoint(BOARD.w, BOARD.h, -T),
    ...slots.flatMap((s, i) =>
      boards[i]
        ? [
            benchPoint(s.x, SLOT_Y - CARD_T, CARD_H + PULL),
            benchPoint(s.x + s.w, SLOT_Y - CARD_T, CARD_H + PULL),
          ]
        : [benchPoint(s.x + s.w, SLOT_Y - CARD_T, 20)]
    ),
  ];
  const pad = 10;
  const minX = Math.min(...pts.map((p) => p[0])) - pad;
  const minY = Math.min(...pts.map((p) => p[1])) - pad;
  const vw = Math.max(...pts.map((p) => p[0])) + pad + 8 - minX;
  const vh = Math.max(...pts.map((p) => p[1])) + pad + 14 - minY;

  return (
    <div
      data-print="hide"
      data-bench
      data-powered={powered ? "" : undefined}
      className="mt-8 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center"
    >
      <div className="relative">
        <svg
          viewBox={`${minX.toFixed(1)} ${minY.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`}
          aria-hidden
          focusable="false"
          className="poster block h-auto w-full"
        >
          <defs>
            <pattern
              id="bench-dim"
              width="1"
              height="1"
              patternUnits="userSpaceOnUse"
            >
              <rect
                x="0.15"
                y="0.15"
                width="0.7"
                height="0.7"
                className="dot-off"
              />
            </pattern>
          </defs>
          {/* Its shadow on the mat, then its edge, then its top. */}
          <g transform={`translate(10 18) ${BENCH_TOP}`}>
            <rect
              width={BOARD.w}
              height={BOARD.h}
              rx={14}
              className="shade"
              fillOpacity={0.16}
            />
          </g>
          <g transform={`translate(0 ${T}) ${BENCH_TOP}`}>
            <rect
              width={BOARD.w}
              height={BOARD.h}
              rx={14}
              className="f-board edge"
            />
            <rect
              width={BOARD.w}
              height={BOARD.h}
              rx={14}
              className="shade"
              fillOpacity={0.38}
            />
          </g>
          <g transform={BENCH_TOP}>
            <rect
              width={BOARD.w}
              height={BOARD.h}
              rx={14}
              className="f-board edge"
            />
            {[
              [16, 16],
              [BOARD.w - 16, 16],
              [16, BOARD.h - 16],
              [BOARD.w - 16, BOARD.h - 16],
            ].map(([cx, cy]) => (
              <circle
                key={`${cx}:${cy}`}
                cx={cx}
                cy={cy}
                r={6}
                className="f-cap edge"
              />
            ))}
            {/* The traces: chip to display, and back to each board's slot. */}
            <g className="bench-trace">
              {[0, 1, 2, 3].map((k) => (
                <polyline
                  key={k}
                  points={`${CHIP.x + CHIP.w},${CHIP.y + 16 + k * 15} ${GLASS.x - 14},${CHIP.y + 16 + k * 15} ${GLASS.x},${GLASS.y + 14 + k * 14}`}
                />
              ))}
              {slots.map((slot, i) =>
                boards[i] ? (
                  <polyline
                    key={i}
                    data-lit={seated === i ? "" : undefined}
                    points={`${CHIP.x + CHIP.w / 2},${CHIP.y} ${CHIP.x + CHIP.w / 2},${SLOT_Y + 22 + i * 7} ${slot.x + slot.w / 2},${SLOT_Y + 22 + i * 7} ${slot.x + slot.w / 2},${SLOT_Y + 5}`}
                  />
                ) : null
              )}
            </g>
            <rect
              x={CHIP.x}
              y={CHIP.y}
              width={CHIP.w}
              height={CHIP.h}
              rx={4}
              className="f-chip edge"
            />
            {Array.from({ length: 7 }, (_, k) => (
              <React.Fragment key={k}>
                <rect
                  x={CHIP.x + 8 + k * 10}
                  y={CHIP.y - 6}
                  width={4}
                  height={6}
                  className="f-cap"
                />
                <rect
                  x={CHIP.x + 8 + k * 10}
                  y={CHIP.y + CHIP.h}
                  width={4}
                  height={6}
                  className="f-cap"
                />
              </React.Fragment>
            ))}
            <rect
              x={GLASS.x}
              y={GLASS.y}
              width={GLASS.w}
              height={GLASS.h}
              rx={6}
              className="f-glass edge"
            />
            <g
              transform={`translate(${GLASS.x + 3} ${GLASS.y + (GLASS.h - ROWS * DOT) / 2}) scale(${DOT})`}
            >
              <rect width={COLS} height={ROWS} fill="url(#bench-dim)" />
              <path d={frame.on} className="dot-on" />
              <path d={frame.signal} className="dot-signal" />
            </g>
            {/* Each slot's mouth, its contacts showing where it stands empty. */}
            {slots.map((slot, i) => (
              <g key={i}>
                <rect
                  x={slot.x - 4}
                  y={SLOT_Y - CARD_T - 3}
                  width={slot.w + 8}
                  height={CARD_T + 6}
                  rx={2}
                  className="f-slot edge"
                />
                {boards[i]
                  ? null
                  : Array.from(
                      { length: Math.floor((slot.w - 12) / 7) },
                      (_, k) => (
                        <rect
                          key={k}
                          x={slot.x + 6 + k * 7}
                          y={SLOT_Y - CARD_T + 0.5}
                          width={3}
                          height={CARD_T - 1}
                          className="bench-finger"
                        />
                      )
                    )}
              </g>
            ))}
          </g>
          {slots.map((slot, i) => {
            const b = boards[i];
            if (!b) return null;
            const home = seated === i;
            const [fx, fy] = benchPoint(slot.x, SLOT_Y, CARD_H);
            const [bx, by] = benchPoint(slot.x, SLOT_Y - CARD_T, CARD_H);
            const big = slot.w > 100;
            return (
              <g
                key={b.slug}
                className="bench-card"
                data-seated={home ? "" : undefined}
                data-hover={hover === i ? "" : undefined}
                data-focus={focus === i ? "" : undefined}
                style={{ translate: home ? "0 0" : `0 -${PULL}px` }}
              >
                {/* Its back edge, then its face, its fingers under it. */}
                <g transform={FACE(bx, by)}>
                  <rect
                    width={slot.w}
                    height={CARD_H}
                    rx={5}
                    className="f-board edge"
                  />
                  <rect
                    width={slot.w}
                    height={CARD_H}
                    rx={5}
                    className="shade"
                    fillOpacity={0.4}
                  />
                </g>
                <g transform={FACE(fx, fy)}>
                  {Array.from(
                    { length: Math.floor((slot.w - 16) / 7) },
                    (_, k) => (
                      <rect
                        key={k}
                        x={8 + k * 7}
                        y={CARD_H}
                        width={4}
                        height={9}
                        className="bench-finger"
                      />
                    )
                  )}
                  <rect
                    width={slot.w}
                    height={CARD_H}
                    rx={5}
                    className="f-board edge"
                  />
                  <rect
                    x={12}
                    y={36}
                    width={slot.w - 24}
                    height={big ? 40 : 30}
                    rx={3}
                    className="f-chip edge"
                  />
                  <circle
                    cx={slot.w - 15}
                    cy={16}
                    r={5}
                    className="bench-led"
                    data-on={home && b.live ? "" : undefined}
                  />
                  <text x={12} y={21} className="bench-tag">
                    EVT-{pad2(i + 1)}
                  </text>
                  <text className="bench-title max-sm:hidden">
                    {titleLines(b.title, big ? 15 : 9).map((line, n, lines) => (
                      <tspan
                        key={n}
                        x={12}
                        y={CARD_H - 14 - (lines.length - 1 - n) * 16}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                  {/* On a phone the lettering is larger, a word group a line. */}
                  <text className="bench-title sm:hidden">
                    {titleLines(b.title, 9).map((line, n, lines) => (
                      <tspan
                        key={n}
                        x={10}
                        y={CARD_H - 12 - (lines.length - 1 - n) * 22}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              </g>
            );
          })}
          {/* The slots' front lips, over the boards' feet. */}
          {slots.map((slot, i) => (
            <polygon
              key={i}
              points={`${at(slot.x - 4, SLOT_Y + 3)} ${at(slot.x + slot.w + 4, SLOT_Y + 3)} ${at(slot.x + slot.w + 4, SLOT_Y + 3, -5)} ${at(slot.x - 4, SLOT_Y + 3, -5)}`}
              className="f-slot edge"
            />
          ))}
        </svg>
        {slots.map((slot, i) => {
          const b = boards[i];
          if (!b) return null;
          const home = seated === i;
          const left = benchPoint(slot.x, SLOT_Y)[0];
          const right = benchPoint(slot.x + slot.w, SLOT_Y)[0];
          const top = benchPoint(slot.x + slot.w, SLOT_Y, CARD_H + PULL)[1];
          const bottom = benchPoint(slot.x, SLOT_Y)[1] + 10;
          return (
            <button
              key={b.slug}
              type="button"
              aria-pressed={home}
              aria-label={`EVT-${pad2(i + 1)}, ${b.title}: ${home ? "seated, pull it" : "seat it"}`}
              onClick={() => toggle(i)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setHover(i);
              }}
              onPointerLeave={() => setHover(null)}
              // The ring is drawn on the card's own leaning edge, not the
              // upright box of its hit area.
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) setFocus(i);
              }}
              onBlur={() => setFocus(null)}
              className="bench-hit absolute rounded-[6px]"
              style={{
                left: `${((left - minX) / vw) * 100}%`,
                top: `${((top - minY) / vh) * 100}%`,
                width: `${((right - left) / vw) * 100}%`,
                height: `${((bottom - top) / vh) * 100}%`,
              }}
            />
          );
        })}
      </div>

      <div className="min-w-0">
        <p className="flex items-center justify-between border-b border-line-strong pb-2 label">
          <span className="flex items-center gap-2">
            <span
              aria-hidden
              className="led"
              data-on={powered ? "" : undefined}
            />
            Logic board, {powered ? "powered" : "idle"}
          </span>
          <span className="figure whitespace-nowrap">
            Board {pad2(read + 1)} / {pad2(boards.length)}
          </span>
        </p>
        <div aria-live="polite">
          <div
            className="bench-screen mt-5"
            data-on={on ? "" : undefined}
            data-bench-screen
          >
            <div aria-hidden className="bench-screen-picture">
              {board.poster}
            </div>
            {on ? null : (
              <span
                aria-hidden
                className="bench-screen-off label text-(--color-dot)"
              >
                No signal
              </span>
            )}
          </div>
          <p className="mt-4 flex items-baseline justify-between gap-3">
            <span className="text-h3">{board.title}</span>
            <span className="figure text-label text-faint">{board.year}</span>
          </p>
          <p className="mt-1 label">
            EVT-{pad2(read + 1)}, {board.status}
            {on ? ", seated" : ", pulled"}
          </p>
          <p className="mt-3 text-sm text-soft">{board.description}</p>
          <ul className="mt-4 grid border-t border-line font-mono text-[0.8125rem]">
            {board.tags.map((tag, i) => (
              <li
                key={tag}
                className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center border-b border-line py-2"
              >
                <span className="text-faint uppercase">TP{i + 1}</span>
                <span>{tag}</span>
                <span
                  aria-hidden
                  className="led"
                  data-on={on ? "" : undefined}
                />
              </li>
            ))}
          </ul>
        </div>
        <Link
          href={`/lab/${board.slug}`}
          className={cn(
            "hw-key mt-5 inline-flex h-11 items-center gap-2 px-4 font-mono text-label text-ink uppercase",
            !on && "opacity-70"
          )}
        >
          {on ? "Run" : "Open"} EVT-{pad2(read + 1)}
          <span aria-hidden>{">"}</span>
        </Link>
      </div>
    </div>
  );
}

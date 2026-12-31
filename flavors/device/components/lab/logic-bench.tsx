"use client";

import * as React from "react";
import Link from "next/link";
import type { BenchFrame } from "@/flavors/device/lib/bench";
import { COLS, ROWS } from "@/flavors/device/lib/display";
import { pad2 } from "@/flavors/device/lib/product";
import { unitSound } from "@/flavors/device/lib/sound/voices";
import { cn } from "@/flavors/device/lib/utils";

export type BenchBoard = {
  slug: string;
  title: string;
  status: string;
  live: boolean;
  year: number;
  tags: readonly string[];
};

/** The drawing's size, and where the parts sit on it. */
const W = 600;
const H = 300;
const BOARD = { x: 20, y: 92, w: 560, h: 190 };
const GLASS = { x: 180, y: 128, w: 222, h: 66 };
const CHIP = { x: 56, y: 136, w: 84, h: 84 };
/** The daughterboards stand in their slots along the board's front edge. */
const SLOT_Y = 246;
const CARD_H = 196;
/** How far a pulled board stands out of its slot. */
const PULL = 30;
const DOT = (GLASS.w - 6) / COLS;

/** A board's title as the phone letters it: words grouped to the card. */
function titleLines(title: string) {
  const lines: string[] = [];
  for (const word of title.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + word.length < 11)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/**
 * The lab's bench: the unit's logic board, and each prototype a
 * daughterboard standing in a slot on its edge. Press a board to seat it
 * (pressed fully home, its fingers in the slot) and the logic board powers
 * it: its LED lights if it is live, the traces carry it, the board's
 * display spells its name in the unit's own capitals, and its test points
 * are read beside it, with the way into it. Press it again to pull it, and
 * the display falls to the flat line of no signal. One board is powered at
 * a time. Each board is a real toggle (`aria-pressed`); everything moves in
 * CSS and settles, so nothing runs at rest.
 */
export function LogicBench({
  boards,
  frames,
  slots,
}: {
  boards: readonly BenchBoard[];
  /** The display for each board seated, then for none. */
  frames: readonly BenchFrame[];
  slots: readonly { x: number; w: number }[];
}) {
  const [seated, setSeated] = React.useState<number | null>(0);
  const [read, setRead] = React.useState(0);
  const [hover, setHover] = React.useState<number | null>(null);
  const board = boards[read];
  const frame = frames[seated ?? boards.length];
  if (!board || !frame) return null;
  const powered = seated !== null;
  const toggle = (i: number) => {
    unitSound(seated === i ? "key" : "boot");
    setRead(i);
    setSeated((s) => (s === i ? null : i));
  };

  return (
    <div
      data-print="hide"
      data-bench
      data-powered={powered ? "" : undefined}
      className="mt-8 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-center"
    >
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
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
          <rect
            x={BOARD.x + 6}
            y={BOARD.y + 10}
            width={BOARD.w}
            height={BOARD.h}
            rx={14}
            className="shade"
            fillOpacity={0.18}
          />
          <rect
            x={BOARD.x}
            y={BOARD.y}
            width={BOARD.w}
            height={BOARD.h}
            rx={14}
            className="f-board edge"
          />
          {[
            [BOARD.x + 16, BOARD.y + 16],
            [BOARD.x + BOARD.w - 16, BOARD.y + 16],
            [BOARD.x + 16, BOARD.y + BOARD.h - 16],
            [BOARD.x + BOARD.w - 16, BOARD.y + BOARD.h - 16],
          ].map(([cx, cy]) => (
            <circle
              key={`${cx}:${cy}`}
              cx={cx}
              cy={cy}
              r={6}
              className="f-cap edge"
            />
          ))}
          {/* The traces: chip to display, and on to each slot. */}
          <g className="bench-trace">
            {[0, 1, 2, 3].map((k) => (
              <polyline
                key={k}
                points={`${CHIP.x + CHIP.w},${CHIP.y + 18 + k * 16} ${GLASS.x - 14},${CHIP.y + 18 + k * 16} ${GLASS.x},${GLASS.y + 14 + k * 12}`}
              />
            ))}
            {slots.map((slot, i) => (
              <polyline
                key={i}
                data-lit={seated === i ? "" : undefined}
                points={`${CHIP.x + CHIP.w / 2},${CHIP.y + CHIP.h} ${CHIP.x + CHIP.w / 2},${SLOT_Y - 12 - i * 6} ${slot.x + slot.w / 2},${SLOT_Y - 12 - i * 6} ${slot.x + slot.w / 2},${SLOT_Y}`}
              />
            ))}
          </g>
          <rect
            x={CHIP.x}
            y={CHIP.y}
            width={CHIP.w}
            height={CHIP.h}
            rx={4}
            className="f-chip edge"
          />
          {Array.from({ length: 8 }, (_, k) => (
            <React.Fragment key={k}>
              <rect
                x={CHIP.x + 8 + k * 9.5}
                y={CHIP.y - 6}
                width={4}
                height={6}
                className="f-cap"
              />
              <rect
                x={CHIP.x + 8 + k * 9.5}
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
          {slots.map((slot, i) => {
            const b = boards[i];
            if (!b) return null;
            const home = seated === i;
            return (
              <g key={b.slug}>
                <rect
                  x={slot.x - 4}
                  y={SLOT_Y - 2}
                  width={slot.w + 8}
                  height={14}
                  rx={3}
                  className="f-slot edge"
                />
                <g
                  className="bench-card"
                  data-seated={home ? "" : undefined}
                  data-hover={hover === i ? "" : undefined}
                  style={{ translate: home ? "0 0" : `0 -${PULL}px` }}
                >
                  {/* The gold fingers, hidden in the slot when seated. */}
                  {Array.from(
                    { length: Math.floor((slot.w - 16) / 7) },
                    (_, k) => (
                      <rect
                        key={k}
                        x={slot.x + 8 + k * 7}
                        y={SLOT_Y}
                        width={4}
                        height={10}
                        className="bench-finger"
                      />
                    )
                  )}
                  <rect
                    x={slot.x}
                    y={SLOT_Y - CARD_H}
                    width={slot.w}
                    height={CARD_H}
                    rx={6}
                    className="f-board edge"
                  />
                  <rect
                    x={slot.x + 12}
                    y={SLOT_Y - CARD_H + 44}
                    width={slot.w - 24}
                    height={slot.w - 24 > 90 ? 70 : 50}
                    rx={3}
                    className="f-chip edge"
                  />
                  <circle
                    cx={slot.x + slot.w - 16}
                    cy={SLOT_Y - CARD_H + 18}
                    r={5}
                    className="bench-led"
                    data-on={home && b.live ? "" : undefined}
                  />
                  <text
                    x={slot.x + 12}
                    y={SLOT_Y - CARD_H + 23}
                    className="bench-tag"
                  >
                    EVT-{pad2(i + 1)}
                  </text>
                  <text
                    x={slot.x + 12}
                    y={SLOT_Y - 22}
                    className="bench-title max-sm:hidden"
                  >
                    {b.title}
                  </text>
                  {/* On a phone the lettering is larger, a word group a line. */}
                  <text className="bench-title sm:hidden">
                    {titleLines(b.title).map((line, n, lines) => (
                      <tspan
                        key={n}
                        x={slot.x + 12}
                        y={SLOT_Y - 20 - (lines.length - 1 - n) * 24}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
        {slots.map((slot, i) => {
          const b = boards[i];
          if (!b) return null;
          const home = seated === i;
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
              className="bench-hit absolute rounded-[6px]"
              style={{
                left: `${(slot.x / W) * 100}%`,
                top: `${((SLOT_Y - CARD_H - PULL) / H) * 100}%`,
                width: `${(slot.w / W) * 100}%`,
                height: `${((CARD_H + PULL + 12) / H) * 100}%`,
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
            Logic board, {powered ? "powered" : "no board seated"}
          </span>
          <span className="figure">
            Slot {pad2(read + 1)} / {pad2(boards.length)}
          </span>
        </p>
        <div aria-live="polite">
          <p className="mt-5 flex items-baseline justify-between gap-3">
            <span className="text-h3">{board.title}</span>
            <span className="figure text-label text-faint">{board.year}</span>
          </p>
          <p className="mt-1 label">
            EVT-{pad2(read + 1)}, {board.status}
            {seated === read ? ", seated" : ", pulled"}
          </p>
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
                  data-on={seated === read ? "" : undefined}
                />
              </li>
            ))}
          </ul>
        </div>
        <Link
          href={`/lab/${board.slug}`}
          className={cn(
            "hw-key mt-5 inline-flex h-11 items-center gap-2 px-4 font-mono text-label text-ink uppercase",
            seated !== read && "opacity-70"
          )}
        >
          {seated === read ? "Run" : "Open"} EVT-{pad2(read + 1)}
          <span aria-hidden>{">"}</span>
        </Link>
      </div>
    </div>
  );
}

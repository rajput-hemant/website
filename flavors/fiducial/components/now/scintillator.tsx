"use client";

import * as React from "react";
import { pad2 } from "@/flavors/fiducial/lib/collection";
import {
  baseLine,
  pulseAt,
  pulseHeights,
  pulsePath,
  type Scope,
} from "@/flavors/fiducial/lib/instruments";
import { cn, cssVars } from "@/flavors/fiducial/lib/utils";

export type ScintNote = {
  key: string;
  /** Words in the note: its pulse height. */
  words: number;
  /** The note itself, its link kept. */
  content: React.ReactNode;
};

const SCOPE: Scope = { width: 600, height: 150, base: 126, reach: 100 };

/**
 * The notes in hand with a scintillator counter beside them: one paddle
 * per note, its light piped to a phototube and a scope. Press a paddle
 * (or point at a note, or step with the arrow keys) and the paddle
 * flashes, the note it counts is marked, and its pulse is redrawn on the
 * scope, as tall as the note is long. Every pulse is always drawn, faint,
 * so the still scope (no script, motion off, paper) says the same; the
 * flash is a CSS animation that ends, so a lit counter draws nothing.
 */
export function Scintillator({
  notes,
  label,
}: {
  notes: readonly ScintNote[];
  label: string;
}) {
  const [lit, setLit] = React.useState(-1);
  /** Bumped on every hit, so the same paddle can flash twice. */
  const [shot, setShot] = React.useState(0);
  const bank = React.useRef<HTMLDivElement>(null);
  const n = notes.length;
  const heights = pulseHeights(notes.map((note) => note.words));

  const hit = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(n - 1, i));
    setLit(next);
    setShot((s) => s + 1);
    if (focus)
      bank.current
        ?.querySelectorAll<HTMLButtonElement>("[data-paddle]")
        [next]?.focus({ preventScroll: true });
  };

  if (n === 0) return null;
  const tab = lit === -1 ? 0 : lit;
  const phase = shot % 2 === 0 ? "a" : "b";

  return (
    <div className="fd-scint-wrap">
      <ol className="fd-notes">
        {notes.map((note, i) => (
          <li
            key={note.key}
            className="fd-notes-note"
            data-lit={i === lit ? "" : undefined}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" && i !== lit) hit(i);
            }}
            onFocus={() => {
              if (i !== lit) hit(i);
            }}
          >
            <span aria-hidden className="fd-notes-ring">
              {pad2(i + 1)}
            </span>
            <p>{note.content}</p>
          </li>
        ))}
      </ol>

      <figure className="fd-scint" data-print="hide" data-phase={phase}>
        <figcaption className="fd-scint-cap">
          <span>Scintillator · {pad2(n)} paddles</span>
          <span>Pulse height: words in the note</span>
        </figcaption>
        <div className="fd-scint-rig">
          <div
            ref={bank}
            role="toolbar"
            aria-label={label}
            aria-orientation="vertical"
            className="fd-scint-bank"
            onKeyDown={(event) => {
              const at = lit === -1 ? 0 : lit;
              if (event.key === "ArrowDown" || event.key === "ArrowRight") {
                event.preventDefault();
                hit(lit === -1 ? 0 : at + 1, true);
              } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
                event.preventDefault();
                hit(at - 1, true);
              } else if (event.key === "Home") {
                event.preventDefault();
                hit(0, true);
              } else if (event.key === "End") {
                event.preventDefault();
                hit(n - 1, true);
              }
            }}
          >
            {notes.map((note, i) => (
              <button
                key={note.key}
                type="button"
                data-paddle=""
                tabIndex={i === tab ? 0 : -1}
                aria-pressed={i === lit}
                aria-label={`Paddle ${pad2(i + 1)}, note ${pad2(i + 1)}: ${note.words} words`}
                className="fd-scint-paddle"
                data-lit={i === lit ? "" : undefined}
                style={cssVars({ "--h": (heights[i] ?? 0.2).toFixed(3) })}
                onClick={() => hit(i)}
              >
                <span aria-hidden className="fd-scint-id">
                  {pad2(i + 1)}
                </span>
                <span aria-hidden className="fd-scint-slab" />
              </button>
            ))}
          </div>
          <svg
            aria-hidden
            focusable="false"
            viewBox="0 0 120 100"
            preserveAspectRatio="none"
            className="fd-scint-guide"
          >
            <path d="M0 4 L70 38 V62 L0 96 Z" className="fd-scint-fish" />
            <rect
              x="70"
              y="36"
              width="44"
              height="28"
              rx="5"
              className="fd-scint-tube"
            />
            <rect
              x="70"
              y="36"
              width="44"
              height="28"
              rx="5"
              className={cn("fd-scint-cathode", lit !== -1 && "is-on")}
            />
          </svg>
        </div>
        <svg
          aria-hidden
          focusable="false"
          viewBox={`0 0 ${SCOPE.width} ${SCOPE.height}`}
          className="fd-scint-scope"
        >
          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1="0"
              x2={SCOPE.width}
              y1={SCOPE.base - f * SCOPE.reach}
              y2={SCOPE.base - f * SCOPE.reach}
              className="fd-scint-grid"
            />
          ))}
          <path d={baseLine(SCOPE)} className="fd-scint-base" />
          {notes.map((note, i) => {
            const x = pulseAt(i, n, SCOPE);
            return (
              <g key={note.key}>
                <path
                  d={pulsePath(x, heights[i] ?? 0.2, SCOPE)}
                  pathLength={1}
                  className="fd-scint-pulse"
                  data-lit={i === lit ? "" : undefined}
                />
                <text x={x} y={SCOPE.height - 6} className="fd-scint-tick">
                  {pad2(i + 1)}
                </text>
              </g>
            );
          })}
        </svg>
        <p aria-live="polite" className="fd-scint-read">
          {lit === -1
            ? "Press a paddle, or point at a note, to count it."
            : `Paddle ${pad2(lit + 1)} · a pulse of ${notes[lit]?.words ?? 0} words`}
        </p>
      </figure>
    </div>
  );
}

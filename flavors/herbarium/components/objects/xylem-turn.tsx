"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/herbarium/components/scene/lazy-scene-loader";
import { keyStep } from "@/flavors/herbarium/lib/side-drag";
import { cssVars } from "@/flavors/herbarium/lib/utils";
import { turnTo, wedgeAt } from "@/flavors/herbarium/lib/xylem";
import { xylemStore } from "@/flavors/herbarium/lib/xylem-slice";

import { sceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

import { useSideDrag } from "./use-side-drag";

export type WedgeFacts = {
  id: string;
  n: number;
  company: string;
  title: string;
  angle: number;
  open: boolean;
  rings: number;
  beside: number;
  dates: string;
};

/** Degrees the disc turns for a pixel dragged sideways. */
const DEG_PER_PX = 0.5;

const two = (n: number) => String(n).padStart(2, "0");
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

function besideWords(beside: number): string {
  if (beside === 0) return "grown alone";
  return `grown beside ${plural(beside, "other station", "other stations")} at most`;
}

/**
 * Turns the xylarium disc under its reading needle: one tab stop (a
 * slider, arrows a station, Home and End the first and the newest), a
 * sideways drag that turns the wood with the hand and lets it settle on the
 * nearest wedge, and a tap on a wedge that brings it round. The turn is a
 * CSS rotation (a transition with motion on, at once without it), so
 * nothing runs at rest. The station under the needle is read out below.
 *
 * With motion on, the drawn wood is the poster of a lit slice in the
 * shared scene (`scene/slice.ts`): the page hands it the stations as its
 * board and every turn through `xylemStore`, and the slice turns with the
 * drawing's own curve under the numbers and the needle, which stay drawn
 * over it. Without WebGL, or with motion off, the drawing is the disc.
 */
export function XylemTurn({
  wedges,
  start,
  first,
  board,
  wood,
  marks,
  scale,
}: {
  wedges: readonly WedgeFacts[];
  start: number;
  first: string;
  /** The stations as the scene's slice board (`sliceBoard`). */
  board: string;
  wood: React.ReactNode;
  marks: React.ReactNode;
  scale: React.ReactNode;
}) {
  const count = wedges.length;
  const startWedge = wedges[start];
  const initial = startWedge ? turnTo(startWedge.angle, 0) : 0;
  const [index, setIndex] = React.useState(start);
  const hostRef = React.useRef<HTMLDivElement>(null);
  const turn = React.useRef(initial);
  const from = React.useRef(initial);
  const headingId = React.useId();
  const motion = useMotionOn();

  // The scene's slice starts where the drawing does; the slot's
  // `data-scene-board` asks for it (read by the shared DOM scan).
  React.useLayoutEffect(() => {
    xylemStore.setState({ turn: initial, dragging: false, current: start });
    sceneStore.setState({ board });
  }, [board, initial, start]);

  const write = (deg: number, dragging: boolean, current: number) => {
    turn.current = deg;
    xylemStore.setState({ turn: deg, dragging, current });
    const host = hostRef.current;
    if (!host) return;
    host.style.setProperty("--turn", `${Math.round(deg * 100) / 100}deg`);
    host.toggleAttribute("data-dragging", dragging);
  };

  const pick = (next: number) => {
    const wedge = wedges[next];
    if (!wedge) return;
    write(turnTo(wedge.angle, turn.current), false, next);
    setIndex(next);
  };

  useSideDrag(hostRef, {
    drag(dx) {
      const deg = from.current + dx * DEG_PER_PX;
      const at = wedgeAt(deg, count);
      write(deg, true, at);
      setIndex(at);
    },
    end({ dragged, vx, target }) {
      if (!dragged) {
        const hit = target?.closest("[data-pick]");
        const n = hit instanceof SVGElement ? Number(hit.dataset.pick) : NaN;
        if (Number.isInteger(n)) pick(n);
        from.current = turn.current;
        return;
      }
      // A flick carries on a little way before the wood settles.
      const thrown = turn.current + vx * 0.12 * DEG_PER_PX;
      pick(wedgeAt(thrown, count));
      from.current = turn.current;
    },
  });

  // Each wedge's own wood is marked while it is under the needle.
  React.useEffect(() => {
    for (const el of hostRef.current?.querySelectorAll<SVGElement>(
      "[data-wedge]"
    ) ?? []) {
      el.toggleAttribute("data-current", Number(el.dataset.wedge) === index);
    }
  }, [index]);

  // The station under the needle answers on the stem below: its leaf takes
  // the wedge's colour, so the slide and the record read as one specimen.
  const readId = wedges[index]?.id;
  React.useEffect(() => {
    if (!readId) return;
    const entry = document.getElementById(readId);
    if (!entry?.classList.contains("stem-entry")) return;
    entry.setAttribute("data-read", "");
    return () => entry.removeAttribute("data-read");
  }, [readId]);

  const wedge = wedges[index];
  if (!wedge) return null;
  const valueText = `Station ${two(wedge.n)}, ${wedge.company}, ${wedge.title}, ${wedge.dates}, ${plural(wedge.rings, "ring", "rings")}`;

  return (
    <section aria-labelledby={headingId} className="xylem" data-print="hide">
      <div className="xylem__head">
        <h2 id={headingId} className="label text-ink">
          Xylarium slide &middot; the record cut across
        </h2>
        <p className="mt-2 max-w-[44ch] text-sm text-soft">
          A ring a month from {first} to now, each as wide as the stations
          working that month. Every station keeps one wedge of the wood.
        </p>
      </div>
      <div
        ref={hostRef}
        role="slider"
        tabIndex={0}
        aria-labelledby={headingId}
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={wedge.n}
        aria-valuetext={valueText}
        aria-orientation="horizontal"
        className="xylem__host"
        style={cssVars({ "--turn": `${initial}deg` })}
        onKeyDown={(event) => {
          const next = keyStep(event.key, index, count);
          if (next === null) return;
          event.preventDefault();
          pick(next);
          from.current = turn.current;
        }}
      >
        <div data-scene-slot data-scene-board={board} className="xylem__slot">
          <div data-scene-poster className="xylem__poster">
            {wood}
          </div>
          {motion ? <LazySceneLoader route="work" /> : null}
        </div>
        <div className="xylem__disc">{marks}</div>
        {scale}
      </div>
      <div className="xylem__read">
        <p className="label">
          Under the needle &middot; station {two(wedge.n)} of {two(count)}{" "}
          &middot;{" "}
          {wedge.open ? (
            <span className="text-accent">In flower</span>
          ) : (
            "Closed"
          )}
        </p>
        <p className="mt-3 text-h3">{wedge.company}</p>
        <p className="mt-1 text-soft">{wedge.title}</p>
        <p className="mt-3 text-sm figures">
          {wedge.dates} &middot; {plural(wedge.rings, "ring", "rings")} &middot;{" "}
          {besideWords(wedge.beside)}
        </p>
        <p className="mt-3">
          <a
            href={`#${wedge.id}`}
            className="inline-flex min-h-11 items-center text-sm underline decoration-accent underline-offset-[0.2em]"
          >
            Read station {two(wedge.n)}
          </a>
        </p>
        <p className="xylem__hint mt-2 text-sm text-soft" data-print="hide">
          <span className="xylem__hint-fine">
            Drag the disc sideways to turn it, press a wedge, or use the arrow
            keys.
          </span>
          <span className="xylem__hint-touch">
            Swipe the disc sideways to turn it, or tap a wedge.
          </span>
        </p>
      </div>
    </section>
  );
}

"use client";

import * as React from "react";
import {
  bandsCut,
  HEAD_STEPS,
  headRadius,
  LATHE,
  latheLineKey,
  type LatheBand,
  type LatheLine,
} from "@/flavors/runout/lib/lathe";
import { voices } from "@/flavors/runout/lib/sound/voices";
import { cssVars } from "@/flavors/runout/lib/utils";

import { isSoundOn, playVoice } from "@/lib/sound";
import {
  useRangeScrub,
  valueAt,
} from "@/components/semantic/showcase/use-range-scrub";

export type DeskTake = {
  take: string;
  title: string;
  end: number;
  bands: readonly LatheBand[];
  lines: readonly LatheLine[];
};

/** A whole cut, edge to end, when the lathe runs it (ms). */
const CUT_MS = 3400;
/** The head's rest, out past the lacquer's edge, in drawing units. */
const REST = 48;
/** The uncut gloss is drawn a hair past the cut's start, so the edge is covered. */
const BLANK = LATHE.outer + 3;
/**
 * The carriage is fed by a screw: a pull across this share of the
 * drawing's width runs the whole cut, so the head moves slower than the
 * hand and a band is easy to stop in.
 */
const FEED = 0.45;

const motionOn = () => document.documentElement.dataset.motion === "on";
const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Runs the cutting room. One take is on the lathe at a time. `head` is
 * where the cutting head is and `cut` the furthest it has gone, both in
 * steps of the travel from the lacquer's edge (0) to the end of the cut
 * (HEAD_STEPS): a groove once cut stays cut, and the head moved back out
 * rides lifted over it. Three ways to move it, one value:
 *
 * - drag the carriage, anywhere on the drawing, sideways: in to cut, out
 *   to lift (a finger moving mostly up or down scrolls the page; a tap
 *   does nothing);
 * - the "Cutting head" range, by keys, or by a sideways drag along it;
 * - "Cut take 01", which lets the lathe run the rest of the cut and lift
 *   the head back to rest, or with motion off cuts it at once.
 *
 * It writes custom properties on the figure (the gloss's scale, the
 * carriage's place, the label's turn) and marks on the drawing's take
 * groups, so the server's drawing is never re-rendered and a still lathe
 * draws nothing.
 */
export function LatheDesk({
  takes,
  children,
}: {
  takes: readonly DeskTake[];
  children: React.ReactNode;
}) {
  const [index, setIndex] = React.useState(0);
  const [head, setHeadState] = React.useState(0);
  const [cut, setCut] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [running, setRunning] = React.useState(false);
  const [status, setStatus] = React.useState("");
  const figure = React.useRef<HTMLElement>(null);
  const frame = React.useRef(0);
  const headRef = React.useRef(0);
  const take = takes[index] ?? takes[0];

  const setHead = React.useCallback((next: number) => {
    const v = Math.round(Math.min(HEAD_STEPS, Math.max(0, next)));
    headRef.current = v;
    setHeadState(v);
    setCut((c) => Math.max(c, v));
  }, []);

  const stopRun = React.useCallback(() => {
    if (frame.current !== 0) {
      cancelAnimationFrame(frame.current);
      // A run stopped by hand is no longer cutting; say nothing of it.
      setStatus("");
    }
    frame.current = 0;
    setRunning(false);
  }, []);

  React.useEffect(() => {
    const el = figure.current;
    el?.toggleAttribute("data-ready", true);
    return () => {
      el?.removeAttribute("data-ready");
      if (frame.current !== 0) cancelAnimationFrame(frame.current);
    };
  }, []);

  // The take on the lathe: its grooves and its label show, the others hide.
  React.useEffect(() => {
    const el = figure.current;
    if (!el) return;
    for (const group of el.querySelectorAll<HTMLElement | SVGElement>(
      ".lathe-take"
    )) {
      group.toggleAttribute(
        "data-current",
        group.dataset.take === String(index)
      );
    }
  }, [index]);

  // The carriage, dragged on the drawing. It follows the pointer from
  // where it was grabbed, so a press never jumps the head.
  const grab = React.useRef<{ share: number; head: number } | null>(null);
  const art = useRangeScrub({
    half: 0,
    onScrub: (share) => {
      if (!take) return;
      const from = grab.current;
      if (!from) {
        grab.current = { share, head: headRef.current };
        return;
      }
      // Leftwards, in over the disc, cuts on.
      setHead(from.head + ((from.share - share) / FEED) * HEAD_STEPS);
      setDragging(true);
    },
  });
  const onArtDown = (event: React.PointerEvent<HTMLDivElement>) => {
    grab.current = null;
    stopRun();
    art.onPointerDown?.(event);
  };
  // The drag ends wherever the press does: a release or cancel anywhere,
  // or a move with no button held (a release lost off the page).
  React.useEffect(() => {
    if (!dragging) return;
    const off = () => {
      setDragging(false);
      grab.current = null;
    };
    const move = (event: PointerEvent) => {
      if (event.buttons === 0) off();
    };
    addEventListener("pointerup", off);
    addEventListener("pointercancel", off);
    addEventListener("pointermove", move, { passive: true });
    return () => {
      removeEventListener("pointerup", off);
      removeEventListener("pointercancel", off);
      removeEventListener("pointermove", move);
    };
  }, [dragging]);

  const range = useRangeScrub({
    onScrub: (share) => {
      stopRun();
      setHead(valueAt(share, 0, HEAD_STEPS));
    },
  });

  /** Let the lathe cut the rest of the take, then lift the head to rest. */
  const runCut = (to: number) => {
    stopRun();
    const fresh = to !== index || cut >= HEAD_STEPS;
    if (to !== index) setIndex(to);
    const target = takes[to];
    if (!target) return;
    const line = target.lines.find((l) => l.key === "done")?.text ?? "";
    if (fresh) {
      setCut(0);
      setHead(0);
    }
    if (!motionOn()) {
      setCut(HEAD_STEPS);
      setHead(0);
      setStatus(line);
      return;
    }
    const from = fresh ? 0 : Math.max(cut, headRef.current);
    const span = Math.max(1, ((HEAD_STEPS - from) / HEAD_STEPS) * CUT_MS);
    let start = -1;
    setRunning(true);
    setStatus(`Cutting ${target.take}, ${target.title}`);
    if (isSoundOn()) playVoice(voices.needle);
    const step = (now: number) => {
      if (start < 0) start = now;
      const t = Math.min(1, (now - start) / span);
      setHead(from + t * (HEAD_STEPS - from));
      if (t < 1) {
        frame.current = requestAnimationFrame(step);
        return;
      }
      frame.current = 0;
      setRunning(false);
      setHead(0);
      setStatus(line);
    };
    frame.current = requestAnimationFrame(step);
  };

  const fresh = () => {
    stopRun();
    setCut(0);
    setHead(0);
    setStatus(take ? `A blank lacquer for ${take.take}` : "");
  };

  if (!take) return null;
  const h = head / HEAD_STEPS;
  const c = cut / HEAD_STEPS;
  const shown = latheLineKey(take, h, c);
  const done = bandsCut(take, c);
  const edge = round(cut === 0 ? 1 : headRadius(take, c) / BLANK);
  const carriage = head === 0 ? REST : round(headRadius(take, h) - LATHE.outer);
  const cutting = head > 0 && head >= cut && cut < HEAD_STEPS;
  const valueText =
    take.lines.find((line) => line.key === shown)?.text ?? `${head}%`;

  return (
    <figure
      ref={figure}
      className="lathe"
      data-take={index}
      data-cutting={cutting || running ? "" : undefined}
      data-moving={dragging || running ? "" : undefined}
      data-parked={head === 0 ? "" : undefined}
      style={cssVars({
        "--lathe-edge": String(edge),
        "--lathe-end": String(round(take.end / BLANK)),
        "--lathe-head": `${carriage}px`,
        "--lathe-turn": `${round(h * 2)}turn`,
      })}
    >
      <div className="lathe-stage" {...art} onPointerDown={onArtDown}>
        {children}
      </div>
      <figcaption className="lathe-caption">
        <p className="lathe-readout mono">
          {takes.flatMap((t, i) =>
            t.lines.map((line) => (
              <span
                key={`${i}:${line.key}`}
                className="lathe-line"
                data-shown={i === index && line.key === shown ? "" : undefined}
                data-print-line={
                  i === index && line.key === "done" ? "" : undefined
                }
              >
                {line.text}
              </span>
            ))
          )}
        </p>
        <ol className="lathe-log mono" aria-label="Cutting log">
          {take.bands.map((band, i) => (
            <li
              key={band.name}
              data-cut={i < done ? "" : undefined}
              data-under={
                shown === `cut-${i}` || shown === `over-${i}` ? "" : undefined
              }
            >
              <span className="sr-only">{i < done ? "Cut: " : "To cut: "}</span>
              {band.name}
            </li>
          ))}
        </ol>
        <div className="lathe-controls" data-print="hide">
          <label className="lathe-range">
            <span className="mono">Cutting head</span>
            <span className="lathe-track" {...range}>
              <input
                type="range"
                min={0}
                max={HEAD_STEPS}
                step={1}
                value={head}
                aria-valuetext={valueText}
                onChange={(event) => {
                  stopRun();
                  setHead(Number(event.currentTarget.value));
                }}
              />
            </span>
          </label>
          <div className="lathe-takes">
            {takes.map((t, i) => (
              <button
                key={t.take}
                type="button"
                className="lathe-cut mono"
                onClick={() => runCut(i)}
              >
                <span aria-hidden className="lathe-cut-mark" />
                Cut {t.take.toLowerCase()}
              </button>
            ))}
            <button
              type="button"
              className="lathe-cut mono"
              onClick={fresh}
              disabled={cut === 0}
            >
              New lacquer
            </button>
          </div>
        </div>
        <p role="status" className="sr-only" data-lathe-status>
          {status}
        </p>
      </figcaption>
    </figure>
  );
}

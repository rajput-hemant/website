"use client";

import * as React from "react";
import {
  mouthAt,
  mouthKey,
  type DiscBand,
} from "@/flavors/runout/lib/inner-sleeve";
import { cssVars } from "@/flavors/runout/lib/utils";

import {
  useRangeScrub,
  valueAt,
} from "@/components/semantic/showcase/use-range-scrub";

export type SlideLine = { key: string; code?: string; text: string };

/**
 * Slides the inner sleeve's record out. One value, 0 (in) to 100 (clear),
 * owned by a native range; the sleeve drives it by drag (sideways; a
 * finger moving mostly up or down is left to scroll the page) and a tap
 * or click on it pulls the record out or pushes it back. The value is one
 * custom property, so a still record draws nothing. Every line of the
 * readout is laid in one cell and only the one for the band at the mouth
 * shows, so it never changes height.
 */
export function InnerSleeveSlide({
  start,
  bands,
  lines,
  print,
  children,
}: {
  start: number;
  /** The small print on the paper sleeve. */
  print: string;
  bands: readonly Pick<DiscBand, "outer" | "inner">[];
  lines: readonly SlideLine[];
  children: React.ReactNode;
}) {
  const [out, setOut] = React.useState(start);
  const [dragging, setDragging] = React.useState(false);
  const stage = React.useRef<HTMLDivElement>(null);
  const outRef = React.useRef(out);
  React.useEffect(() => {
    outRef.current = out;
  }, [out]);
  const shown = mouthKey(mouthAt(out / 100, bands));
  // A finger on the range acts only on a tap or a sideways drag; a swipe
  // up or down that starts on it scrolls the page.
  const scrub = useRangeScrub({
    onScrub: (share) => setOut(valueAt(share, 0, 100)),
  });

  React.useEffect(() => {
    const el = stage.current;
    if (!el) return;
    el.style.touchAction = "pan-y";
    el.style.userSelect = "none";
    el.style.webkitUserSelect = "none";
    let id = -1;
    let touch = false;
    let active = false;
    let swallow = false;
    let startX = 0;
    let startY = 0;
    let from = 0;
    let width = 1;

    const end = () => {
      id = -1;
      if (active) setDragging(false);
      active = false;
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
    function up(event: PointerEvent) {
      if (event.pointerId !== id) return;
      // A mouse or pen drag ends in a click to ignore; a finger drag never does.
      swallow = active && event.type === "pointerup" && !touch;
      end();
    }
    function move(event: PointerEvent) {
      if (event.pointerId !== id) return;
      // A move with no button down: the release was lost (off the window).
      if (event.buttons === 0) {
        swallow = false;
        end();
        return;
      }
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!active) {
        if (Math.hypot(dx, dy) < (touch ? 10 : 4)) return;
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          end();
          return;
        }
        active = true;
        setDragging(true);
        try {
          el?.setPointerCapture(id);
        } catch {
          // The pointer is already gone.
        }
      }
      setOut(Math.round(Math.min(100, Math.max(0, from + (dx / width) * 100))));
    }
    const down = (event: PointerEvent) => {
      swallow = false;
      if (id !== -1 || event.button !== 0) return;
      id = event.pointerId;
      touch = event.pointerType === "touch";
      startX = event.clientX;
      startY = event.clientY;
      from = outRef.current;
      // The record travels its own width: half the stage.
      width = Math.max(1, el.getBoundingClientRect().width / 2);
      addEventListener("pointermove", move, { passive: true });
      addEventListener("pointerup", up);
      addEventListener("pointercancel", up);
    };
    const click = () => {
      if (swallow) {
        swallow = false;
        return;
      }
      setOut(outRef.current < 50 ? 100 : 0);
    };
    const noDrag = (event: DragEvent) => event.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("click", click);
    el.addEventListener("dragstart", noDrag);
    el.toggleAttribute("data-ready", true);
    return () => {
      end();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("click", click);
      el.removeEventListener("dragstart", noDrag);
      el.removeAttribute("data-ready");
    };
  }, []);

  return (
    <div className="inner-sleeve-play">
      <div
        ref={stage}
        aria-hidden
        className="inner-stage"
        data-dragging={dragging ? "" : undefined}
        style={cssVars({ "--out": String(out / 100) })}
      >
        <div className="inner-record">{children}</div>
        <div className="inner-paper">
          <span className="mono">{print}</span>
        </div>
      </div>
      <div className="inner-readout">
        {lines.map((line) => (
          <p
            key={line.key}
            data-shown={line.key === shown ? "" : undefined}
            className="inner-line"
          >
            {line.code ? (
              <span className="mono text-ink">{line.code} · </span>
            ) : null}
            {line.text}
          </p>
        ))}
      </div>
      <label className="inner-range">
        <span className="mono">Slide it out</span>
        <span className="inner-track" {...scrub}>
          <input
            type="range"
            min={0}
            max={100}
            value={out}
            aria-valuetext={
              lines.find((line) => line.key === shown)?.text ?? `${out}%`
            }
            onChange={(event) => setOut(Number(event.currentTarget.value))}
          />
        </span>
      </label>
    </div>
  );
}

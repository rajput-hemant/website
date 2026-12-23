"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  panelsInView,
  partReading,
  restingStops,
  stepStop,
} from "@/flavors/raking/lib/handscroll";
import { cn } from "@/flavors/raking/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

const BandRake = dynamic(
  () => import("./band-rake").then((mod) => mod.BandRake),
  { ssr: false }
);

const PANEL = "[data-hs-panel]";

/** Share of the scroll that must be in view before the wheel unrolls it. */
const ENGAGED = 0.8;

/**
 * The handscroll (emakimono): the case study unrolled sideways, the garden
 * running along its top edge as one band and the text in panels below.
 * From 1024px with motion on it is a native horizontal scroller with snap:
 * a trackpad, the wheel, the arrow keys on the focused scroll, the two
 * buttons under the band, or dragging the band itself unroll it. A plain
 * wheel unrolls it only while the whole scroll is in view and it has
 * further to go that way; at either end the wheel scrolls the page again,
 * so it never holds the reader. Narrower, or with motion off, the same
 * panels stack down the page (styles.css), and these controls stand aside.
 */
export function Handscroll({
  label,
  count,
  children,
  className,
}: {
  label: string;
  /** How many panels, for the reading "2 of 7" before measuring. */
  count: number;
  children: React.ReactNode;
  className?: string;
}) {
  const scroller = React.useRef<HTMLDivElement>(null);
  const [view, setView] = React.useState<[number, number]>([0, 0]);
  const [ends, setEnds] = React.useState({ start: true, end: false });
  const [wide, setWide] = React.useState(false);
  const motion = useMotionOn();

  /** Each panel's resting scroll position, held inside the travel. */
  const stopsOf = React.useCallback((el: HTMLElement) => {
    const edge = el.getBoundingClientRect().left;
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
    const left = el.scrollLeft;
    const raw = [...el.querySelectorAll<HTMLElement>(PANEL)].map(
      (panel) => left + panel.getBoundingClientRect().left - edge - pad
    );
    return restingStops(raw, el.scrollWidth - el.clientWidth);
  }, []);
  /** Where a press of the buttons is rolling to, until the roll ends. */
  const aim = React.useRef(-1);

  React.useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const horizontal = el.scrollWidth > el.clientWidth + 1;
      setWide(horizontal);
      if (!horizontal) return;
      const left = el.scrollLeft;
      const [first, last] = panelsInView(stopsOf(el), left);
      setView((prev) =>
        prev[0] === first && prev[1] === last ? prev : [first, last]
      );
      setEnds({
        start: left <= 2,
        end: left + el.clientWidth >= el.scrollWidth - 2,
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(onScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [stopsOf]);

  // Dragging the band rolls the scroll by hand (a mouse or pen; a finger
  // already scrolls it natively).
  React.useEffect(() => {
    const el = scroller.current;
    const band = el?.querySelector<HTMLElement>("[data-hs-band]");
    if (!el || !band) return;
    // A press here rolls the scroll: never a selection or a native drag.
    band.style.userSelect = "none";
    band.style.webkitUserSelect = "none";
    let id = -1;
    let startX = 0;
    let from = 0;
    let moved = false;
    const end = () => {
      id = -1;
      el.removeAttribute("data-rolling");
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === id) end();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0 || id !== -1) return;
      if (el.scrollWidth <= el.clientWidth + 1) return;
      id = e.pointerId;
      startX = e.clientX;
      from = el.scrollLeft;
      moved = false;
      // The release can land off the band before any move captured the
      // pointer: the window hears it, so the gesture always ends.
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // No button held: the release was lost somewhere; nothing rolls.
      if (e.buttons === 0) {
        end();
        return;
      }
      const dx = e.clientX - startX;
      if (!moved) {
        if (Math.abs(dx) < 4) return;
        moved = true;
        el.setAttribute("data-rolling", "");
        try {
          band.setPointerCapture(id);
        } catch {
          // The pointer is already gone.
        }
      }
      el.scrollLeft = from - dx;
    };
    const noDrag = (e: DragEvent) => e.preventDefault();
    band.addEventListener("pointerdown", down);
    band.addEventListener("pointermove", move);
    band.addEventListener("dragstart", noDrag);
    return () => {
      end();
      band.removeEventListener("pointerdown", down);
      band.removeEventListener("pointermove", move);
      band.removeEventListener("dragstart", noDrag);
      band.style.userSelect = "";
      band.style.webkitUserSelect = "";
    };
  }, []);

  // A plain vertical wheel unrolls the scroll while it is all in view.
  React.useEffect(() => {
    const el = scroller.current;
    if (!el || !motion) return;
    let target = -1;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) return;
      const r = el.getBoundingClientRect();
      const seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (seen < Math.min(r.height, innerHeight) * ENGAGED) return;
      const unit =
        e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? el.clientWidth : 1;
      const delta = e.deltaY * unit;
      const from = target >= 0 ? target : el.scrollLeft;
      // At the end it is turning towards, the page has the wheel back.
      if ((delta > 0 && from >= max - 1) || (delta < 0 && from <= 1)) {
        target = -1;
        return;
      }
      e.preventDefault();
      target = Math.min(max, Math.max(0, from + delta));
      el.setAttribute("data-rolling", "");
      el.scrollTo({ left: target, behavior: "smooth" });
    };
    const onEnd = () => {
      target = -1;
      el.removeAttribute("data-rolling");
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scrollend", onEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scrollend", onEnd);
    };
  }, [motion]);

  const go = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    // From where the scroll is (or is already rolling to), not from a
    // panel's index: the last panels share one stop at the end.
    const from = aim.current >= 0 ? aim.current : el.scrollLeft;
    const target = stepStop(stopsOf(el), from, dir);
    if (target === null) return;
    aim.current = motion ? target : -1;
    el.scrollTo({ left: target, behavior: motion ? "smooth" : "auto" });
  };

  React.useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const done = () => {
      aim.current = -1;
    };
    el.addEventListener("scrollend", done);
    return () => el.removeEventListener("scrollend", done);
  }, []);

  return (
    <div
      className={cn("rl-hs", className)}
      data-wide={wide ? "" : undefined}
      data-start={ends.start ? "" : undefined}
      data-end={ends.end ? "" : undefined}
    >
      <div className="rl-hs-controls" hidden={!wide}>
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={ends.start}
          className="rl-tool"
        >
          <span aria-hidden>← </span>Roll back
        </button>
        <div aria-hidden className="rl-hs-rod">
          <span className="rl-hs-rod-mark" />
        </div>
        <p className="rl-hs-hint label">Wheel or drag to unroll</p>
        <p className="label figures">{partReading(view, count)}</p>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={ends.end}
          className="rl-tool"
        >
          Unroll<span aria-hidden> →</span>
        </button>
      </div>
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        // Focusable so the arrow keys roll it, as any scrolling region.
        tabIndex={0}
        className="rl-hs-scroller"
      >
        {children}
      </div>
      {wide && motion ? <BandRake scroller={scroller} /> : null}
      <div aria-hidden className="rl-hs-edge" data-side="start" />
      <div aria-hidden className="rl-hs-edge" data-side="end">
        <span className="rl-hs-edge-arrow">→</span>
      </div>
    </div>
  );
}

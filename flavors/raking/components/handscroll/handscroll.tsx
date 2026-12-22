"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { cn } from "@/flavors/raking/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

const BandRake = dynamic(
  () => import("./band-rake").then((mod) => mod.BandRake),
  { ssr: false }
);

const PANEL = "[data-hs-panel]";

/**
 * The handscroll (emakimono): the case study unrolled sideways, the garden
 * running along its top edge as one band and the text in panels below.
 * From 1024px with motion on it is a native horizontal scroller with snap:
 * a trackpad, Shift and the wheel, the arrow keys on the focused scroll, the
 * two buttons, or dragging the band itself unroll it; vertical scrolling
 * always scrolls the page. Narrower, or with motion off, the same panels
 * stack down the page (styles.css), and these controls stand aside.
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
  const [at, setAt] = React.useState(0);
  const [ends, setEnds] = React.useState({ start: true, end: false });
  const [wide, setWide] = React.useState(false);
  const motion = useMotionOn();

  const panels = React.useCallback(
    () => [...(scroller.current?.querySelectorAll<HTMLElement>(PANEL) ?? [])],
    []
  );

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
      const all = panels();
      const edge = el.getBoundingClientRect().left;
      let current = 0;
      all.forEach((panel, i) => {
        if (panel.getBoundingClientRect().left - edge <= el.clientWidth * 0.4)
          current = i;
      });
      setAt(current);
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
  }, [panels]);

  // Dragging the band rolls the scroll by hand (a mouse or pen; a finger
  // already scrolls it natively).
  React.useEffect(() => {
    const el = scroller.current;
    const band = el?.querySelector<HTMLElement>("[data-hs-band]");
    if (!el || !band) return;
    let id = -1;
    let startX = 0;
    let from = 0;
    let moved = false;
    const down = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      if (el.scrollWidth <= el.clientWidth + 1) return;
      id = e.pointerId;
      startX = e.clientX;
      from = el.scrollLeft;
      moved = false;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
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
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      el.removeAttribute("data-rolling");
    };
    band.addEventListener("pointerdown", down);
    band.addEventListener("pointermove", move);
    band.addEventListener("pointerup", up);
    band.addEventListener("pointercancel", up);
    return () => {
      band.removeEventListener("pointerdown", down);
      band.removeEventListener("pointermove", move);
      band.removeEventListener("pointerup", up);
      band.removeEventListener("pointercancel", up);
    };
  }, []);

  const go = (step: number) => {
    const el = scroller.current;
    const target = panels()[Math.min(count - 1, Math.max(0, at + step))];
    if (!el || !target) return;
    const edge = el.getBoundingClientRect().left;
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
    el.scrollTo({
      left: el.scrollLeft + target.getBoundingClientRect().left - edge - pad,
      behavior: motion ? "smooth" : "auto",
    });
  };

  return (
    <div className={cn("rl-hs", className)} data-wide={wide ? "" : undefined}>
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
        <p className="label figures">
          Part {Math.min(count, at + 1)} of {count}
        </p>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={ends.end}
          className="rl-tool"
        >
          Unroll<span aria-hidden> →</span>
        </button>
        <p className="rl-hs-hint label">
          Drag the garden to unroll it, or Shift and the wheel
        </p>
      </div>
    </div>
  );
}

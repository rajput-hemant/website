"use client";

import * as React from "react";

import { spring, type Spring } from "@/lib/scene/math";

/** Degrees of swing a pixel of pointer speed gives a print. */
const PUSH = 0.35;
const MAX = 14;

/**
 * Brush a print on the drying line, or flick it on a touch screen, and it
 * swings on its clip and settles. One damped spring per print, stepped only
 * while some print still moves, so the line is idle when nobody touches it.
 * Decorative: with motion off nothing swings.
 */
export function SwingLayer() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const line = ref.current?.parentElement;
    if (!line) return;
    const prints = Array.from(
      line.querySelectorAll<HTMLElement>("[data-swing]")
    );
    const springs: Spring[] = prints.map(() => ({ x: 0, v: 0 }));
    let raf = 0;
    let last = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
      last = now;
      let moving = false;
      springs.forEach((s, i) => {
        if (spring(s, 0, dt, 60, 4, 0.02)) moving = true;
        prints[i]?.style.setProperty("--swing", `${s.x.toFixed(2)}deg`);
      });
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    const onMove = (event: PointerEvent) => {
      if (document.documentElement.dataset.motion !== "on") return;
      // The browser re-sends a move when a swinging print slides under a
      // resting pointer; only a pointer that moved pushes.
      if (event.movementX === 0) return;
      const target =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-swing]")
          : null;
      const i = target ? prints.indexOf(target) : -1;
      const s = springs[i];
      if (!s) return;
      s.v = Math.max(
        -MAX * 8,
        Math.min(MAX * 8, s.v + event.movementX * PUSH * 8)
      );
      s.x = Math.max(-MAX, Math.min(MAX, s.x));
      wake();
    };
    line.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(raf);
      line.removeEventListener("pointermove", onMove);
    };
  }, []);
  return <span ref={ref} hidden />;
}

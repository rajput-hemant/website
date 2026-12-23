"use client";

import * as React from "react";
import { cn } from "@/flavors/raking/lib/utils";

import { tokenColor, watchTheme } from "@/lib/scene/colors";

/** How long a stroke stays in the gravel before it settles away, ms. */
const SETTLE_MS = 2600;
/** Tines of the rake, px either side of the stroke. */
const TINES = [-7.5, -2.5, 2.5, 7.5];
const MAX_POINTS = 240;

type Point = { x: number; y: number; t: number; nx: number; ny: number };

/**
 * The rake over the scroll's band, for a fine pointer: passing over the
 * gravel draws four tines along the stroke, which settle back into the
 * band's own rows over a few seconds. A 2D canvas over the visible band
 * only; it draws while a stroke is fresh and stops when the last one has
 * settled, so a still page draws nothing. Strokes keep their place in the
 * band as the scroll rolls.
 */
export function BandRake({
  scroller,
}: {
  scroller: React.RefObject<HTMLDivElement | null>;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const el = scroller.current;
    const band = el?.querySelector<HTMLElement>("[data-hs-band]");
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!el || !band || !canvas || !ctx) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const points: Point[] = [];
    let frame = 0;
    let width = 0;
    let height = 0;
    let crest = "#34322d";
    let trough = "#2a2622";

    const size = () => {
      const r = band.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = el.clientWidth;
      height = r.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // The tokens are light-dark() pairs: resolved for the theme now, and
    // again whenever it flips.
    const paint = () => {
      crest = tokenColor("--color-crest", crest);
      trough = tokenColor("--color-veranda", trough);
      if (points.length > 1) wake();
    };

    const draw = (now: number) => {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
      while (points.length && now - (points[0]?.t ?? now) > SETTLE_MS)
        points.shift();
      if (points.length < 2) return;
      const left = el.scrollLeft;
      ctx.lineCap = "round";
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (!a || !b || b.t - a.t > 120) continue;
        const life = 1 - (now - b.t) / SETTLE_MS;
        if (life <= 0) continue;
        for (const off of TINES) {
          // A trough beside each crest, so the tines read as cut gravel.
          ctx.strokeStyle = trough;
          ctx.globalAlpha = life * 0.22;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(a.x - left + a.nx * (off + 1.2), a.y + a.ny * (off + 1.2));
          ctx.lineTo(b.x - left + b.nx * (off + 1.2), b.y + b.ny * (off + 1.2));
          ctx.stroke();
          ctx.strokeStyle = crest;
          ctx.globalAlpha = life * 0.55;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x - left + a.nx * off, a.y + a.ny * off);
          ctx.lineTo(b.x - left + b.nx * off, b.y + b.ny * off);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (el.hasAttribute("data-rolling")) return;
      const r = band.getBoundingClientRect();
      const x = e.clientX - el.getBoundingClientRect().left + el.scrollLeft;
      const y = e.clientY - r.top;
      const last = points.at(-1);
      let nx = 0;
      let ny = 1;
      if (last) {
        const dx = x - last.x;
        const dy = y - last.y;
        const len = Math.hypot(dx, dy);
        if (len < 3) return;
        nx = -dy / len;
        ny = dx / len;
      }
      points.push({ x, y, t: performance.now(), nx, ny });
      if (points.length > MAX_POINTS) points.shift();
      wake();
    };
    const leave = () => {
      const last = points.at(-1);
      // Breaks the stroke, so re-entering elsewhere draws no long line.
      if (last) last.t -= 200;
    };

    size();
    paint();
    const offTheme = watchTheme(paint);
    const ro = new ResizeObserver(size);
    ro.observe(el);
    band.addEventListener("pointermove", move, { passive: true });
    band.addEventListener("pointerleave", leave, { passive: true });
    el.addEventListener("scroll", wake, { passive: true });
    return () => {
      ro.disconnect();
      offTheme();
      band.removeEventListener("pointermove", move);
      band.removeEventListener("pointerleave", leave);
      el.removeEventListener("scroll", wake);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [scroller]);

  return <canvas ref={canvasRef} aria-hidden className={cn("rl-hs-rake")} />;
}

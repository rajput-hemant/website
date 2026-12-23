"use client";

import * as React from "react";

import { tokenColor, watchTheme } from "@/lib/scene/colors";

/** How long a stroke stays in the gravel before it settles away, ms. */
const SETTLE_MS = 4000;
/** Tines either side of the stroke, in units of the local row pitch. */
const TINES = [-1.5, -0.5, 0.5, 1.5];
const MAX_POINTS = 320;
/** A gap this long between two points breaks the stroke, ms. */
const BREAK_MS = 140;

type Point = {
  x: number;
  y: number;
  t: number;
  nx: number;
  ny: number;
  /** A held button or a finger: the rake bites deeper. */
  deep: boolean;
};

/** The drawn plate as the visitor sees it: its viewBox, slice-fitted. */
type Fit = {
  scale: number;
  dx: number;
  dy: number;
  /** The horizon in plate px, or 0 for a plate seen from above. */
  horizon: number;
  stones: Path2D[];
};

/** The visible drawing inside the slot (one per breakpoint). */
function visibleDrawing(slot: HTMLElement): SVGSVGElement | null {
  for (const svg of slot.querySelectorAll<SVGSVGElement>(
    "[data-scene-poster] svg"
  )) {
    if (svg.getBoundingClientRect().width > 0) return svg;
  }
  return null;
}

function fitOf(slot: HTMLElement, width: number, height: number): Fit | null {
  const svg = visibleDrawing(slot);
  const box = svg?.viewBox.baseVal;
  if (!svg || !box || !box.width || !box.height) return null;
  // preserveAspectRatio="xMidYMid slice": cover, centred.
  const scale = Math.max(width / box.width, height / box.height);
  const dx = (width - box.width * scale) / 2;
  const dy = (height - box.height * scale) / 2;
  const sky = svg.querySelector<SVGRectElement>(".rl-sky");
  const horizon = sky ? sky.height.baseVal.value * scale + dy : 0;
  const stones: Path2D[] = [];
  for (const path of svg.querySelectorAll<SVGPathElement>(".rl-stone")) {
    const d = path.getAttribute("d");
    if (!d) continue;
    const local = new Path2D();
    local.addPath(new Path2D(d), new DOMMatrix([scale, 0, 0, scale, dx, dy]));
    stones.push(local);
  }
  return { scale, dx, dy, horizon, stones };
}

/**
 * The rake over the drawn plate, for when the live garden cannot run (a
 * device the performance monitor stepped down, or no WebGL): the same
 * gesture as the scene's, a fine pointer passing over the gravel or a
 * finger dragging it, draws four tines along the stroke, spaced by the
 * plate's depth so they lie on the ground, held off the stones, and
 * settling back into the rows in four seconds. A 2D canvas whose frame
 * loop runs only while a stroke is fresh, so a still page draws nothing.
 */
export function PosterRake() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const slot =
      canvas?.parentElement?.closest<HTMLElement>("[data-scene-slot]");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !slot || !ctx) return;

    const points: Point[] = [];
    let frame = 0;
    let width = 0;
    let height = 0;
    let fit: Fit | null = null;
    let pressed = false;
    const overhead = slot.dataset.view === "above";
    let crest = "#34322d";
    let trough = "#2a2622";

    const size = () => {
      const r = slot.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = r.width;
      height = r.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fit = fitOf(slot, width, height);
      points.length = 0;
      ctx.clearRect(0, 0, width, height);
    };
    const paint = () => {
      crest = tokenColor("--color-crest", crest);
      trough = tokenColor("--color-veranda", trough);
    };

    /** Row pitch where the stroke is, px: wider near, finer far. */
    const pitch = (y: number) => {
      const unit = Math.max(2.4, Math.min(9, width / 150));
      // Seen from above the ground is level with the eye: one pitch.
      if (overhead) return unit;
      // From the veranda the far gravel is the top of the plate, or the
      // horizon where the drawing has a sky.
      const top = fit ? Math.max(0, fit.horizon) : 0;
      const depth = (y - top) / Math.max(1, height - top);
      return unit * Math.max(0.25, Math.min(1.2, depth * 1.1));
    };

    const draw = (now: number) => {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
      while (points.length && now - (points[0]?.t ?? now) > SETTLE_MS)
        points.shift();
      // A lone point is a stroke just begun: kept for the next move.
      if (points.length < 2) return;
      ctx.lineCap = "round";
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (!a || !b || b.t - a.t > BREAK_MS) continue;
        const life = 1 - (now - b.t) / SETTLE_MS;
        if (life <= 0) continue;
        const bite = b.deep ? 1 : 0.6;
        const pa = pitch(a.y);
        const pb = pitch(b.y);
        for (const tine of TINES) {
          // A trough beside each crest, so the tines read as cut gravel.
          ctx.strokeStyle = trough;
          ctx.globalAlpha = life * 0.2 * bite;
          ctx.lineWidth = Math.max(1, pb * 0.7);
          ctx.beginPath();
          ctx.moveTo(
            a.x + a.nx * (tine + 0.25) * pa,
            a.y + a.ny * (tine + 0.25) * pa
          );
          ctx.lineTo(
            b.x + b.nx * (tine + 0.25) * pb,
            b.y + b.ny * (tine + 0.25) * pb
          );
          ctx.stroke();
          ctx.strokeStyle = crest;
          ctx.globalAlpha = life * 0.6 * bite;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x + a.nx * tine * pa, a.y + a.ny * tine * pa);
          ctx.lineTo(b.x + b.nx * tine * pb, b.y + b.ny * tine * pb);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      // Stones block the rake: their outlines are cut out of the strokes.
      if (fit && fit.stones.length) {
        ctx.globalCompositeOperation = "destination-out";
        for (const stone of fit.stones) ctx.fill(stone);
        ctx.globalCompositeOperation = "source-over";
      }
      frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const breakStroke = () => {
      const last = points.at(-1);
      if (last) last.t -= BREAK_MS + 1;
    };
    const add = (e: PointerEvent) => {
      const r = slot.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (fit && fit.horizon > 0 && y < fit.horizon) {
        breakStroke();
        return;
      }
      const last = points.at(-1);
      let nx = 0;
      let ny = 1;
      if (last && performance.now() - last.t <= BREAK_MS) {
        const dx = x - last.x;
        const dy = y - last.y;
        const len = Math.hypot(dx, dy);
        if (len < 3) return;
        nx = -dy / len;
        ny = dx / len;
        // The first point of a stroke takes the stroke's direction too.
        if (points.length > 1) {
          const prev = points.at(-2);
          if (prev && last.t - prev.t > BREAK_MS) {
            last.nx = nx;
            last.ny = ny;
          }
        } else {
          last.nx = nx;
          last.ny = ny;
        }
      }
      points.push({ x, y, t: performance.now(), nx, ny, deep: pressed });
      if (points.length > MAX_POINTS) points.shift();
      wake();
    };

    const up = () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      pressed = false;
      breakStroke();
    };
    const move = (e: PointerEvent) => {
      // A release lost off the page: the press is over.
      if (pressed && e.buttons === 0) up();
      if (e.pointerType === "touch" && !pressed) return;
      add(e);
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pressed = true;
      breakStroke();
      // A release off the plate still lifts the rake: the window hears it.
      window.addEventListener("pointerup", up, { passive: true });
      window.addEventListener("pointercancel", up, { passive: true });
      add(e);
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") pressed = false;
      breakStroke();
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    size();
    paint();
    const offTheme = watchTheme(() => {
      paint();
      if (points.length > 1) wake();
    });
    const ro = new ResizeObserver(size);
    ro.observe(slot);
    slot.style.touchAction = "pan-y";
    slot.style.userSelect = "none";
    slot.style.webkitUserSelect = "none";
    slot.addEventListener("pointermove", move, { passive: true });
    slot.addEventListener("pointerdown", down, { passive: true });
    slot.addEventListener("pointerleave", leave, { passive: true });
    slot.addEventListener("dragstart", noDrag);
    return () => {
      ro.disconnect();
      offTheme();
      slot.removeEventListener("pointermove", move);
      slot.removeEventListener("pointerdown", down);
      slot.removeEventListener("pointerleave", leave);
      slot.removeEventListener("dragstart", noDrag);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      slot.style.touchAction = "";
      slot.style.userSelect = "";
      slot.style.webkitUserSelect = "";
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-poster-rake
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
}

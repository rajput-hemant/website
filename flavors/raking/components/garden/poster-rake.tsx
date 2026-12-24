"use client";

import * as React from "react";
import {
  furrowLight,
  reverses,
  type FurrowLight,
} from "@/flavors/raking/lib/garden/furrow";
import { currentHour, subscribeHour } from "@/flavors/raking/lib/garden/hour";

import { tokenColor, watchTheme } from "@/lib/scene/colors";

/** How long a stroke stays in the gravel before it settles away, ms. */
const SETTLE_MS = 4000;
/**
 * A stroke made with a held button or a finger settles only this far: it
 * stays drawn in the gravel for the rest of the visit, fainter than fresh.
 */
const KEEP_LIFE = 0.5;
/** Furrows either side of the stroke, in units of the local row pitch. */
const TINES = [-1.5, -0.5, 0.5, 1.5];
/** The lit crests between and beside the furrows. */
const CRESTS = [-2, -1, 0, 1, 2];
const MAX_POINTS = 1600;
/** A gap this long between two points breaks the stroke, ms. */
const BREAK_MS = 140;
/** Side of the grain tile, px. */
const GRAIN = 96;

type Point = {
  x: number;
  y: number;
  t: number;
  /** A held button or a finger: the rake bites deeper. */
  deep: boolean;
};

/**
 * Normals along points `from` to `to` of a stroke, written into `nx` and
 * `ny` at the same indices, keeping the rake's heading: each takes the side
 * of the one before it, so on a reversal the head turns and pulls back over
 * its own furrows instead of crossing its tines into an X.
 */
export function rakeHead(
  points: ReadonlyArray<{ x: number; y: number }>,
  from: number,
  to: number,
  nx: Float32Array,
  ny: Float32Array
) {
  let px = 0;
  let py = 1;
  for (let i = from; i <= to; i++) {
    const a = points[Math.max(from, i - 1)];
    const b = points[Math.min(to, i + 1)];
    let x = px;
    let y = py;
    if (a && b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      // A turn on the spot has no direction: the head holds its heading.
      if (len > 0.5) {
        x = -dy / len;
        y = dx / len;
        if (i > from && x * px + y * py < 0) {
          x = -x;
          y = -y;
        }
      }
    }
    nx[i] = x;
    ny[i] = y;
    px = x;
    py = y;
  }
}

/** A tile of fine grain, punched out of the furrows so they read as gravel. */
function grainTile(): HTMLCanvasElement | null {
  const tile = document.createElement("canvas");
  tile.width = GRAIN;
  tile.height = GRAIN;
  const g = tile.getContext("2d");
  if (!g) return null;
  const img = g.createImageData(GRAIN, GRAIN);
  // A fixed sequence, so the grain is the same on every visit.
  let seed = 7;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const r = seed / 2147483647;
    img.data[i + 3] = r > 0.62 ? Math.round((r - 0.62) * 560) : 0;
  }
  g.putImageData(img, 0, 0);
  return tile;
}

function luminance(rgb: string) {
  const [r = 0, g = 0, b = 0] = (rgb.match(/\d+/g) ?? []).map(Number);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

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
 * finger dragging it, smooths the old rows under and cuts four soft
 * furrows, each lit on the wall that faces the hour's sun and shaded on
 * the wall turned from it, with lit crests between them, grained like
 * gravel, spaced by the plate's depth so they lie on the ground, held off
 * the stones, and settling back into the rows in four seconds; a stroke
 * made with a held button or a finger settles only halfway and stays for
 * the visit (the canvas keeps it, so it costs nothing at rest). A stroke
 * pulled back on itself starts afresh at the turn and smooths what it
 * crosses, so a reversal re-rakes cleanly. A 2D canvas whose frame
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
    // The rake's head per point, kept between frames.
    const nx = new Float32Array(MAX_POINTS + 1);
    const ny = new Float32Array(MAX_POINTS + 1);
    // How square to the light each point's furrows lie: + lights the wall
    // on the head's left, - the one on its right, 0 runs along the light.
    const face = new Float32Array(MAX_POINTS + 1);
    const key: FurrowLight = { x: 0, y: -1, relief: 0.6 };
    const relight = () => {
      furrowLight(
        currentHour(),
        document.documentElement.dataset.theme === "dark",
        key
      );
    };
    let frame = 0;
    let width = 0;
    let height = 0;
    let fit: Fit | null = null;
    let pressed = false;
    const overhead = slot.dataset.view === "above";
    let gravel = "#dad6cb";
    let lit = "#f8f5ee";
    let shade = "#2a2622";
    const tile = grainTile();
    const grain = tile ? ctx.createPattern(tile, "repeat") : null;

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
      gravel = tokenColor("--color-gravel", gravel);
      shade = tokenColor("--color-veranda", shade);
      // The crest catches the light: the paper by day, the line by night.
      const paper = tokenColor("--color-paper", lit);
      const line = tokenColor("--color-crest", lit);
      lit = luminance(paper) > luminance(line) ? paper : line;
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

    /**
     * One smooth path along the stroke, `side` pitches off its centre and
     * `lean` pitches more toward whichever side the light falls on there.
     */
    const trace = (from: number, to: number, side: number, lean = 0) => {
      ctx.beginPath();
      let qx = 0;
      let qy = 0;
      for (let i = from; i <= to; i++) {
        const p = points[i];
        if (!p) continue;
        const off = (side + lean * (face[i] ?? 0)) * pitch(p.y);
        const x = p.x + (nx[i] ?? 0) * off;
        const y = p.y + (ny[i] ?? 1) * off;
        if (i === from) ctx.moveTo(x, y);
        else if (i === to) ctx.quadraticCurveTo(qx, qy, x, y);
        // Through the midpoints, so the joints are one continuous curve.
        else if (i > from + 1)
          ctx.quadraticCurveTo(qx, qy, (qx + x) / 2, (qy + y) / 2);
        else ctx.lineTo((qx + x) / 2, (qy + y) / 2);
        qx = x;
        qy = y;
      }
    };

    const drawRun = (from: number, to: number, life: number) => {
      rakeHead(points, from, to, nx, ny);
      let sum = 0;
      let square = 0;
      let deep = false;
      for (let i = from; i <= to; i++) {
        const p = points[i];
        if (!p) continue;
        sum += pitch(p.y);
        deep ||= p.deep;
        const f = (nx[i] ?? 0) * key.x + (ny[i] ?? 1) * key.y;
        face[i] = f;
        square += Math.abs(f);
      }
      const count = to - from + 1;
      const unit = sum / count;
      const bite = deep ? 1 : 0.7;
      // Light across the furrows models them; light along them barely does.
      const model = key.relief * (0.35 + 0.65 * (square / count));
      // The rake turns the old rows under, and any earlier furrow beneath
      // the head with them: gravel smoothed over first, so a stroke pulled
      // back over its own work cuts clean rather than piling up.
      ctx.strokeStyle = gravel;
      ctx.globalAlpha = life * 0.94;
      ctx.lineWidth = unit * 4.6;
      trace(from, to, 0);
      ctx.stroke();
      for (const tine of TINES) {
        // The floor of the trough, soft.
        ctx.strokeStyle = shade;
        ctx.globalAlpha = life * bite * 0.1;
        ctx.lineWidth = unit * 0.8;
        trace(from, to, tine);
        ctx.stroke();
        // The wall turned from the light, in shadow.
        ctx.globalAlpha = life * bite * (0.16 + 0.55 * model);
        ctx.lineWidth = unit * 0.42;
        trace(from, to, tine, 0.3);
        ctx.stroke();
        // The wall facing it, lit.
        ctx.strokeStyle = lit;
        ctx.globalAlpha = life * bite * (0.24 + 0.6 * model);
        ctx.lineWidth = unit * 0.3;
        trace(from, to, tine, -0.3);
        ctx.stroke();
      }
      // The crests the tines push up catch the light on their sunward side.
      ctx.strokeStyle = lit;
      for (const crest of CRESTS) {
        const edge = crest === -2 || crest === 2;
        ctx.globalAlpha = life * bite * (edge ? 0.22 : 0.38) * (0.6 + model);
        ctx.lineWidth = unit * 0.26;
        trace(from, to, crest, -0.14);
        ctx.stroke();
      }
    };

    /** Whether any point of a run was raked with a press: it is kept. */
    const deepRun = (from: number, to: number) => {
      for (let i = from; i <= to; i++) if (points[i]?.deep) return true;
      return false;
    };

    const draw = (now: number) => {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
      // A stroke settles as one, from its last touch; a passing one goes,
      // a pressed one stays.
      let start = 0;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const next = points[i + 1];
        if (!p) break;
        if (next && next.t - p.t <= BREAK_MS) continue;
        if (now - p.t > SETTLE_MS && !deepRun(start, i)) {
          points.splice(start, i - start + 1);
          i = start - 1;
          continue;
        }
        start = i + 1;
      }
      // A lone point is a stroke just begun: kept for the next move.
      if (points.length < 2) return;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      let minX = width;
      let minY = height;
      let maxX = 0;
      let maxY = 0;
      let from = 0;
      let settling = false;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const next = points[i + 1];
        if (!p) break;
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
        if (next && next.t - p.t <= BREAK_MS) continue;
        const fresh = 1 - (now - p.t) / SETTLE_MS;
        const floor = deepRun(from, i) ? KEEP_LIFE : 0;
        if (fresh > floor) settling = true;
        const life = Math.max(floor, fresh);
        if (i > from && life > 0) drawRun(from, i, life);
        from = i + 1;
      }
      // Grain punched out of the strokes: stipple, not ink.
      const pad = 40;
      if (grain && maxX >= minX) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = grain;
        ctx.fillRect(
          minX - pad,
          minY - pad,
          maxX - minX + pad * 2,
          maxY - minY + pad * 2
        );
      }
      ctx.globalAlpha = 1;
      // Stones block the rake: their outlines are cut out of the strokes.
      if (fit && fit.stones.length) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "#000";
        for (const stone of fit.stones) ctx.fill(stone);
      }
      ctx.globalCompositeOperation = "source-over";
      // Once every stroke has settled the canvas holds what is kept, and
      // the loop stops.
      if (settling) frame = requestAnimationFrame(draw);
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
      const now = performance.now();
      const live = last && now - last.t <= BREAK_MS;
      if (live && Math.hypot(x - last.x, y - last.y) < 3) return;
      const prev = points.at(-2);
      if (
        live &&
        prev &&
        last.t - prev.t <= BREAK_MS &&
        reverses(last.x - prev.x, last.y - prev.y, x - last.x, y - last.y)
      ) {
        // Pulled back over its own work: a new stroke from the turn, drawn
        // over the old one, so it smooths what it crosses and cuts afresh.
        breakStroke();
        points.push({ x: last.x, y: last.y, t: now, deep: pressed });
      }
      points.push({ x, y, t: now, deep: pressed });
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
    relight();
    const offTheme = watchTheme(() => {
      paint();
      relight();
      if (points.length > 1) wake();
    });
    // The dial moves the sun: the furrows' light and shade follow it.
    const offHour = subscribeHour(() => {
      relight();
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
      offHour();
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

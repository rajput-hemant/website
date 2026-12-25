"use client";

import * as React from "react";
import { SoundKey } from "@/flavors/ringdown/components/sound/sound-key";
import {
  grainAt,
  settle,
  SETTLE_SECONDS,
  strew,
  type Mode,
} from "@/flavors/ringdown/lib/harmonograph/chladni";
import { hear } from "@/flavors/ringdown/lib/sound/ring";

import { useMotionOn } from "@/components/semantic/use-root-data";

export type PlateNotch = {
  name: string;
  mode: Mode;
  /** Its place along the plate's foot, 0..1 (the middle of its column). */
  at: number;
  /** "(2, 4)". */
  modeText: string;
  /** "Expt. I, Signature field". */
  usedText: string;
};

/** Grains of sand on the plate. */
const GRAINS = 2400;
/** A sideways stroke this long (CSS px) along the plate bows it. */
const BOW_MIN = 24;
/** A press that moves less than this (CSS px) is a tap, and bows too. */
const TAP_MAX = 6;

/**
 * The Chladni plate on the Lab: a square plate strewn with sand, with a
 * notch on its rim for every piece of apparatus the experiments name.
 * Bowed at a notch (its button: click, tap, Enter or Space; or a sideways
 * stroke along the plate, by mouse, pen or finger, bowing at the notch
 * nearest where the stroke began, harder for a longer stroke; or a tap on
 * the plate itself, at the notch nearest the tap) the plate
 * rings in that notch's mode and the sand hops off the moving parts onto
 * the lines that stand still. The sand is drawn on a canvas for the 1.6 s
 * it moves and then the loop stops: nothing runs at rest. With motion off
 * it lies in the new pattern at once. A vertical swipe always scrolls
 * (`touch-action: pan-y`), a touch stroke never swallows a click, the
 * release is heard on the window and a move with no button ends a lost
 * one. On paper the plate prints as it lies, in the light theme's ink.
 */
export function ChladniPlate({ notches }: { notches: readonly PlateNotch[] }) {
  const motion = useMotionOn();
  const [at, setAt] = React.useState(0);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const motionRef = React.useRef(motion);
  React.useEffect(() => {
    motionRef.current = motion;
  }, [motion]);

  // The sand: where it lies, where a run started and ends, each grain's
  // own hop, the run's clock and how hard the bow was drawn.
  const sand = React.useRef<{
    /** Each grain's own place in the even strewing. */
    strewn: Float32Array;
    now: Float32Array;
    from: Float32Array;
    to: Float32Array;
    phase: Float32Array;
    start: number;
    jolt: number;
    raf: number;
    ink: string;
  } | null>(null);

  const draw = React.useCallback((ink?: string) => {
    const canvas = canvasRef.current;
    const s = sand.current;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ink ?? s.ink;
    const r = Math.max(1, w / 360);
    const n = s.now.length / 2;
    for (let i = 0; i < n; i++) {
      const x = (s.now[i * 2] ?? 0) * w;
      const y = (s.now[i * 2 + 1] ?? 0) * h;
      ctx.fillRect(x - r / 2, y - r / 2, r, r);
    }
  }, []);

  // The canvas follows its box and the theme; each redraws once.
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const first = notches[0];
    if (!sand.current && first) {
      const strewn = strew(GRAINS);
      const now = new Float32Array(GRAINS * 2);
      settle(first.mode, strewn, now);
      const phase = strew(GRAINS / 2, 7);
      sand.current = {
        strewn,
        now,
        from: new Float32Array(GRAINS * 2),
        to: new Float32Array(GRAINS * 2),
        phase,
        start: 0,
        jolt: 0,
        raf: 0,
        ink: "",
      };
    }
    const readInk = () => {
      if (sand.current) sand.current.ink = getComputedStyle(canvas).color;
    };
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const side = Math.round(canvas.clientWidth * dpr);
      if (side > 0 && canvas.width !== side) {
        canvas.width = side;
        canvas.height = side;
      }
      readInk();
      draw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    const mo = new MutationObserver(fit);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    // Paper takes the light theme's ink, whatever the screen shows.
    const before = () => {
      const probe = probeRef.current;
      draw(probe ? getComputedStyle(probe).color : undefined);
    };
    const after = () => draw();
    const media = window.matchMedia("print");
    const change = () => (media.matches ? before() : after());
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    media.addEventListener("change", change);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
      media.removeEventListener("change", change);
      const s = sand.current;
      if (s?.raf) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
      }
    };
  }, [draw, notches]);

  const bow = React.useCallback(
    (i: number, jolt: number) => {
      const s = sand.current;
      const notch = notches[i];
      setAt(i);
      if (!s || !notch) return;
      if (s.raf) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
      }
      s.from.set(s.now);
      // Thrown up from the strewing, each grain finds its place on the new
      // lines, so every line fills whatever pattern the sand left.
      settle(notch.mode, s.strewn, s.to);
      if (!motionRef.current) {
        s.now.set(s.to);
        draw();
        return;
      }
      s.start = performance.now();
      s.jolt = Math.min(1, Math.max(0.2, jolt));
      // With sound on, the plate sings in its mode as the sand flies.
      hear((m) => m.bowPlate(notch.mode.m, notch.mode.n, s.jolt));
      const out = [0, 0];
      const a: [number, number] = [0, 0];
      const thrown: [number, number] = [0, 0];
      const b: [number, number] = [0, 0];
      const step = (time: number) => {
        const t = (time - s.start) / 1000;
        const n = s.now.length / 2;
        if (t >= SETTLE_SECONDS) {
          s.now.set(s.to);
          s.raf = 0;
          draw();
          return;
        }
        for (let k = 0; k < n; k++) {
          a[0] = s.from[k * 2] ?? 0;
          a[1] = s.from[k * 2 + 1] ?? 0;
          thrown[0] = s.strewn[k * 2] ?? 0;
          thrown[1] = s.strewn[k * 2 + 1] ?? 0;
          b[0] = s.to[k * 2] ?? 0;
          b[1] = s.to[k * 2 + 1] ?? 0;
          grainAt(a, thrown, b, t, s.phase[k] ?? 0, s.jolt, out);
          s.now[k * 2] = Math.min(1, Math.max(0, out[0] ?? 0));
          s.now[k * 2 + 1] = Math.min(1, Math.max(0, out[1] ?? 0));
        }
        draw();
        s.raf = requestAnimationFrame(step);
      };
      s.raf = requestAnimationFrame(step);
    },
    [draw, notches]
  );

  // A sideways stroke or a tap on the plate bows it at the nearest notch.
  React.useEffect(() => {
    const el = surfaceRef.current;
    if (!el || notches.length === 0) return;
    let id = -1;
    let x0 = 0;
    let y0 = 0;
    let dx = 0;
    let dy = 0;
    let started = 0;
    const nearest = (clientX: number) => {
      const r = el.getBoundingClientRect();
      const f = (clientX - r.left) / Math.max(1, r.width);
      let best = 0;
      let gap = Infinity;
      notches.forEach((n, i) => {
        const d = Math.abs(n.at - f);
        if (d < gap) {
          gap = d;
          best = i;
        }
      });
      return best;
    };
    const stop = () => {
      id = -1;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
    const finish = (released: boolean) => {
      const tapped = released && Math.hypot(dx, dy) < TAP_MAX;
      const bowed = Math.abs(dx) >= BOW_MIN && Math.abs(dx) > Math.abs(dy);
      const from = started;
      stop();
      if (bowed) bow(from, Math.abs(dx) / 220);
      else if (tapped) bow(from, 0.7);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // No button down: the release was lost (outside the window).
      if (e.buttons === 0) {
        finish(false);
        return;
      }
      dx = e.clientX - x0;
      dy = e.clientY - y0;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      dx = e.clientX - x0;
      dy = e.clientY - y0;
      finish(true);
    };
    // A cancelled touch is the page scrolling: no bow.
    const cancel = (e: PointerEvent) => {
      if (e.pointerId === id) stop();
    };
    const down = (e: PointerEvent) => {
      if (id !== -1 || (e.pointerType === "mouse" && e.button !== 0)) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      dx = 0;
      dy = 0;
      started = nearest(e.clientX);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    };
    const noDrag = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("dragstart", noDrag);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("dragstart", noDrag);
      stop();
    };
  }, [bow, notches]);

  const current = notches[at];
  if (!current) return null;
  return (
    <figure className="rd-chladni" aria-labelledby="chladni-caption">
      <div className="rd-chladni-plate">
        <div
          ref={surfaceRef}
          className="rd-chladni-surface"
          data-chladni-surface=""
          aria-hidden
        >
          <canvas ref={canvasRef} className="rd-chladni-sand" />
          <span ref={probeRef} className="rd-chladni-print-ink" />
          <span className="rd-chladni-clamp" />
        </div>
        <div
          className="rd-chladni-rim"
          role="group"
          aria-label="Bow the plate at a piece of apparatus"
        >
          {notches.map((n, i) => (
            <button
              key={n.name}
              type="button"
              className="rd-chladni-notch"
              aria-pressed={i === at}
              aria-label={`Bow the plate at ${n.name}, mode ${n.modeText}`}
              data-voice="instrument"
              onClick={() => bow(i, 0.7)}
            >
              <span className="rd-chladni-notch-mark" />
              <span className="rd-chladni-notch-name">{n.name}</span>
            </button>
          ))}
        </div>
      </div>
      <figcaption id="chladni-caption" className="rd-chladni-caption">
        <span className="label">Fig. 6. The plate, strewn with sand</span>
        <SoundKey />
        <span className="rd-chladni-read" aria-live="polite">
          Bowed at <em>{current.name}</em>: mode{" "}
          <span className="figures">{current.modeText}</span>
        </span>
        <span className="text-sm text-soft">Used in {current.usedText}.</span>
        <span className="text-sm text-soft" data-print="hide">
          Bow the plate at a piece of apparatus, tap it, or stroke along it
          sideways: the sand leaves the parts that move and gathers on the lines
          that stand still.
        </span>
      </figcaption>
    </figure>
  );
}

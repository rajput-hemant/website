"use client";

import * as React from "react";
import {
  comb,
  drop,
  dropRadius,
  grow,
  pathOf,
  settle,
  thrown,
  walkAt,
  type Dish,
} from "@/flavors/ebru/lib/marbling/dish";
import type { Pigment } from "@/flavors/ebru/lib/marbling/pigments";
import { cn } from "@/flavors/ebru/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

import type { DishDrop } from "./test-dish";

/** Milliseconds a drop takes to spread, and the comb to cross the dish. */
const SPREAD_MS = 460;
const COMB_MS = 900;
const SVG_NS = "http://www.w3.org/2000/svg";

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * The reader's hand in a test dish. A click or a tap drops ink from the
 * chosen pot where it lands; a press and drag (a sideways drag on touch,
 * so a vertical swipe still scrolls) draws a five-tine comb along it. The
 * buttons do the same from the keyboard. A drop spreads over half a
 * second; with motion off it lies at its full size at once. Frames run
 * only while a drop spreads or the comb is moving, then stop.
 */
export function DishHand({
  w,
  h,
  drops,
  pots,
  label,
}: {
  w: number;
  h: number;
  drops: readonly DishDrop[];
  pots: readonly Pigment[];
  label: string;
}) {
  const here = React.useRef<HTMLDivElement>(null);
  const [pot, setPot] = React.useState(0);
  const [tally, setTally] = React.useState({ drops: 0, combs: 0 });
  const motion = useMotionOn();
  const api = React.useRef<{
    dropAt: (x: number, y: number) => void;
    combAcross: () => void;
    clean: () => void;
  } | null>(null);
  const potNow = React.useEffectEvent(() => pots[pot]?.hex ?? "#1c1c1f");
  const motionNow = React.useEffectEvent(() => motion);
  const counted = React.useEffectEvent((what: "drops" | "combs") =>
    setTally((t) => ({ ...t, [what]: t[what] + 1 }))
  );

  React.useEffect(() => {
    const root = here.current?.closest<HTMLElement>(".eb-dish");
    const svg = root?.querySelector<SVGSVGElement>("svg[data-dish]");
    const group = svg?.querySelector<SVGGElement>("[data-dish-inks]");
    if (!root || !svg || !group) return;
    let dish: Dish = thrown(w, h, drops);
    root.dataset.dishLive = "";
    svg.style.touchAction = "pan-y";

    const draw = () => {
      const paths = group.children;
      dish.inks.forEach((ink, i) => {
        let el = paths[i];
        if (!el) {
          el = document.createElementNS(SVG_NS, "path");
          group.append(el);
        }
        el.setAttribute("d", pathOf(ink.points));
        el.setAttribute("fill", ink.hex);
      });
      while (group.children.length > dish.inks.length)
        group.lastElementChild?.remove();
    };

    // One frame loop for everything that moves; it ends when nothing does.
    let frame = 0;
    let spreading: {
      x: number;
      y: number;
      r: number;
      t0: number;
      at: number;
    } | null = null;
    let combing: { t0: number; x: number } | null = null;
    let dirty = false;
    const tick = (now: number) => {
      frame = 0;
      if (spreading) {
        const s = spreading;
        const t = Math.min(1, (now - s.t0) / SPREAD_MS);
        const to = s.r * (0.12 + 0.88 * easeOut(t));
        grow(dish, s.x, s.y, s.at, to);
        s.at = to;
        dirty = true;
        if (t >= 1) {
          settle(dish);
          spreading = null;
        }
      }
      if (combing) {
        const c = combing;
        const t = Math.min(1, (now - c.t0) / COMB_MS);
        const x = w * (0.04 + 0.92 * easeOut(t));
        const gap = dropRadius(dish, 0.075);
        comb(dish, c.x, h / 2, x, h / 2, 9, gap, gap * 0.4);
        c.x = x;
        dirty = true;
        if (t >= 1) combing = null;
      }
      if (dirty) {
        draw();
        dirty = false;
      }
      if (spreading || combing) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const finishSpread = () => {
      if (!spreading) return;
      grow(dish, spreading.x, spreading.y, spreading.at, spreading.r);
      settle(dish);
      spreading = null;
    };

    const dropAt = (x: number, y: number) => {
      finishSpread();
      const r = dropRadius(dish) * (0.85 + Math.random() * 0.3);
      if (!motionNow()) {
        drop(dish, x, y, r, potNow());
        draw();
      } else {
        const start = r * 0.12;
        drop(dish, x, y, start, potNow());
        spreading = { x, y, r, t0: performance.now(), at: start };
        dirty = true;
        wake();
      }
      counted("drops");
    };
    const combAcross = () => {
      finishSpread();
      if (!motionNow()) {
        const gap = dropRadius(dish, 0.075);
        comb(dish, w * 0.04, h / 2, w * 0.96, h / 2, 9, gap, gap * 0.4);
        draw();
      } else {
        combing = { t0: performance.now(), x: w * 0.04 };
        wake();
      }
      counted("combs");
    };
    const clean = () => {
      spreading = null;
      combing = null;
      dish = thrown(w, h, drops);
      draw();
    };
    api.current = { dropAt, combAcross, clean };

    // The pointer, in the dish's own units.
    const point = svg.createSVGPoint();
    const toDish = (e: PointerEvent): [number, number] | null => {
      const m = svg.getScreenCTM();
      if (!m) return null;
      point.x = e.clientX;
      point.y = e.clientY;
      const p = point.matrixTransform(m.inverse());
      return [p.x, p.y];
    };
    let id = -1;
    let touch = false;
    let dragging = false;
    let sx = 0;
    let sy = 0;
    let last: [number, number] = [0, 0];
    const down = (e: PointerEvent) => {
      if (id !== -1 || e.button !== 0) return;
      const at = toDish(e);
      if (!at) return;
      id = e.pointerId;
      touch = e.pointerType === "touch";
      dragging = false;
      sx = e.clientX;
      sy = e.clientY;
      last = at;
      // The release can land off the dish before any move captured the
      // pointer: the window hears it, so the gesture always ends.
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // A mouse with no button held has been released somewhere unseen.
      if (!touch && e.buttons === 0) {
        end();
        return;
      }
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (!dragging) {
        if (Math.hypot(dx, dy) < (touch ? 8 : 4)) return;
        // A finger moving up or down is the page's scroll.
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          end();
          return;
        }
        dragging = true;
        finishSpread();
        try {
          svg.setPointerCapture(id);
        } catch {
          // Gone already: the stroke ends on its own.
        }
        counted("combs");
      }
      const at = toDish(e);
      if (!at) return;
      const gap = dropRadius(dish, 0.12);
      comb(dish, last[0], last[1], at[0], at[1], 5, gap, gap * 0.45);
      last = at;
      dirty = true;
      wake();
    };
    function end() {
      id = -1;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    }
    function up(e: PointerEvent) {
      if (e.pointerId !== id) return;
      end();
      if (dragging || e.type !== "pointerup") return;
      // A tap drops ink only where it lifts on the dish.
      if (!(e.target instanceof Node) || !svg?.contains(e.target)) return;
      const at = toDish(e);
      if (at) dropAt(at[0], at[1]);
    }
    // The ink is combed, never selected or dragged away as an image.
    const noDrag = (e: DragEvent) => e.preventDefault();
    svg.style.userSelect = "none";
    svg.style.webkitUserSelect = "none";
    svg.addEventListener("pointerdown", down);
    svg.addEventListener("pointermove", move);
    svg.addEventListener("dragstart", noDrag);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      svg.removeEventListener("pointerdown", down);
      svg.removeEventListener("pointermove", move);
      svg.removeEventListener("dragstart", noDrag);
      end();
      svg.style.touchAction = "";
      svg.style.userSelect = "";
      svg.style.webkitUserSelect = "";
      delete root.dataset.dishLive;
      api.current = null;
    };
  }, [w, h, drops]);

  const walk = React.useRef(0);
  const chosen = pots[pot];
  return (
    <div ref={here} className="eb-dish-hand">
      <div role="group" aria-label="Pots" className="eb-dish-pots">
        {pots.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={i === pot}
            data-voice="tap"
            onClick={() => setPot(i)}
            className="eb-dish-pot press"
            style={{ color: p.hex }}
          >
            <span aria-hidden className="eb-dish-pot-mark" />
            <span className="sr-only">{p.name}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        <button
          type="button"
          data-voice="tap"
          onClick={() => {
            const at = walkAt({ w, h, inks: [] }, ++walk.current + tally.drops);
            api.current?.dropAt(at[0], at[1]);
          }}
          className={cn(
            "eb-tool press inline-flex min-h-11 items-center gap-2 text-sm text-ink underline decoration-line-strong underline-offset-[0.3em]",
            "fine:hover:text-accent fine:hover:decoration-accent"
          )}
        >
          <span aria-hidden className="eb-tool-mark eb-tool-drop" />
          Drop {chosen ? chosen.name.toLowerCase() : "ink"}
        </button>
        <button
          type="button"
          data-voice="draught"
          onClick={() => api.current?.combAcross()}
          className="eb-tool press inline-flex min-h-11 items-center gap-2 text-sm text-ink underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-accent fine:hover:decoration-accent"
        >
          <span aria-hidden className="eb-tool-mark eb-tool-comb" />
          Draw the comb
        </button>
        <button
          type="button"
          data-voice="pluck"
          onClick={() => {
            api.current?.clean();
            setTally({ drops: 0, combs: 0 });
          }}
          className="eb-tool press inline-flex min-h-11 items-center gap-2 text-sm text-ink underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-accent fine:hover:decoration-accent"
        >
          <span aria-hidden className="eb-tool-mark eb-tool-again" />
          Skim it clean
        </button>
      </div>
      <p role="status" className="label">
        {tally.drops + tally.combs === 0
          ? `${label}: click or tap to drop ${chosen ? chosen.name.toLowerCase() : "ink"}, drag to comb`
          : `${label}: ${tally.drops} ${tally.drops === 1 ? "drop" : "drops"}, ${tally.combs} ${tally.combs === 1 ? "pass" : "passes"} of the comb`}
      </p>
    </div>
  );
}

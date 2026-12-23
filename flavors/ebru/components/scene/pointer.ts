import { kick } from "@/lib/scene/clock";
import { input } from "@/lib/scene/store";

/**
 * The stylus over the bath, written by its listeners and read by the world
 * each frame (fixed fields, so nothing is allocated per move or per frame).
 * Positions are in the stage's own 0..1 (x right, y up, as the shader
 * reads them).
 *
 * A fine pointer is the stylus: moving through the size draws it, pressing
 * and moving draws a comb, a click without a move lets a drop fall. On
 * touch a vertical swipe scrolls the page (touch-action: pan-y, so the
 * browser takes it and cancels the pointer), a sideways drag past a few
 * pixels draws, and a tap that never moved lets a drop fall: a tap never
 * drags.
 */
export type StylusProbe = {
  /** A stroke waiting: from (x0, y0) to (x1, y1) since the last frame. */
  stroke: boolean;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Pressed while it moved: the comb, not the single stylus. */
  comb: boolean;
  /** A drop waiting at (dx, dy). */
  drop: boolean;
  dx: number;
  dy: number;
  /** Where the stylus is, for its dimple in the size; `inside` while over. */
  px: number;
  py: number;
  inside: boolean;
};

export const stylus: StylusProbe = {
  stroke: false,
  x0: 0,
  y0: 0,
  x1: 0,
  y1: 0,
  comb: false,
  drop: false,
  dx: 0,
  dy: 0,
  px: 0.5,
  py: 0.5,
  inside: false,
};

/** Pixels a touch must travel sideways before it draws. */
const TOUCH_SLOP = 8;
/** Pixels a press may wander and still count as a click. */
const CLICK_SLOP = 5;

type Press = {
  id: number;
  x: number;
  y: number;
  moved: boolean;
  touch: boolean;
  drawing: boolean;
};

const isTouch = (e: PointerEvent) =>
  e.pointerType !== "mouse" && e.pointerType !== "pen";

export function bindStylus(host: HTMLElement): () => void {
  let press: Press | null = null;
  let lastX = Number.NaN;
  let lastY = Number.NaN;
  const at = { u: 0, v: 0 };

  const local = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    at.u = r.width ? (e.clientX - r.left) / r.width : 0.5;
    at.v = r.height ? 1 - (e.clientY - r.top) / r.height : 0.5;
  };

  const stroke = (u: number, v: number, comb: boolean) => {
    if (Number.isNaN(lastX)) {
      lastX = u;
      lastY = v;
      return;
    }
    if (!stylus.stroke) {
      stylus.x0 = lastX;
      stylus.y0 = lastY;
    }
    stylus.x1 = u;
    stylus.y1 = v;
    stylus.comb = comb;
    stylus.stroke = true;
    lastX = u;
    lastY = v;
    input.movedAt = performance.now();
  };

  const move = (e: PointerEvent) => {
    local(e);
    const touch = isTouch(e);
    if (!touch) {
      stylus.px = at.u;
      stylus.py = at.v;
      stylus.inside = true;
    }
    if (press && press.id === e.pointerId) {
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      const slop = press.touch ? TOUCH_SLOP : CLICK_SLOP;
      if (!press.moved && Math.hypot(dx, dy) > slop) {
        press.moved = true;
        // A finger draws only when it set off sideways; else the page scrolls.
        press.drawing = !press.touch || Math.abs(dx) > Math.abs(dy);
        lastX = Number.NaN;
      }
      if (press.drawing) stroke(at.u, at.v, !press.touch);
      return;
    }
    if (!touch) stroke(at.u, at.v, false);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      touch: isTouch(e),
      drawing: false,
    };
  };
  const up = (e: PointerEvent) => {
    if (!press || press.id !== e.pointerId) return;
    if (!press.moved) {
      local(e);
      stylus.dx = at.u;
      stylus.dy = at.v;
      stylus.drop = true;
      input.movedAt = performance.now();
    }
    press = null;
    lastX = Number.NaN;
  };
  const cancel = () => {
    press = null;
    lastX = Number.NaN;
  };
  const leave = (e: PointerEvent) => {
    if (!isTouch(e)) {
      stylus.inside = false;
      input.movedAt = performance.now();
      // Leaving the window from the bath sends no pointermove to wake the
      // sleeping clock, and the stylus has to lift off the dye.
      kick();
    }
    lastX = Number.NaN;
  };

  host.style.touchAction = "pan-y";
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerdown", down, { passive: true });
  host.addEventListener("pointerup", up, { passive: true });
  host.addEventListener("pointercancel", cancel, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointerup", up);
    host.removeEventListener("pointercancel", cancel);
    host.removeEventListener("pointerleave", leave);
    host.style.touchAction = "";
    stylus.stroke = false;
    stylus.drop = false;
    stylus.inside = false;
    press = null;
  };
}

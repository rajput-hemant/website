import { kick } from "@/lib/scene/clock";

import type { Turn } from "./studio";

/** The pointer's turn of the pot, written by `bindTurn` and read each frame. */
export const turn: Turn = { delta: 0, dragging: false, fling: 0 };

/** A release later than this after the last move is a hold, not a fling. */
const HELD_MS = 80;
/** The fastest a fling spins the pot, radians a second. */
const MAX_FLING = 14;

/**
 * Drag sideways over the stage to turn the pot on the shelf. A vertical
 * move is left to the page (the host is `touch-action: pan-y`), and there
 * is no wheel handler, so the stage never traps a scroll. Holding still
 * lets the clock sleep; letting go mid-move flings the pot, which slows
 * to a stop.
 */
export function bindTurn(host: HTMLElement) {
  let start: { x: number; y: number; id: number } | null = null;
  let lastX = 0;
  let lastT = 0;
  /** The pointer's smoothed speed, radians a second. */
  let speed = 0;

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || start) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    lastX = e.clientX;
    lastT = e.timeStamp;
    speed = 0;
    turn.fling = 0;
  };
  const move = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!turn.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        start = null;
        return;
      }
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      turn.dragging = true;
      host.setPointerCapture(e.pointerId);
      host.dataset.turning = "";
    }
    const width = host.clientWidth || 1;
    const step = ((e.clientX - lastX) / width) * Math.PI * 1.4;
    const ms = e.timeStamp - lastT;
    if (ms > 0) speed = speed * 0.4 + (step / ms) * 1000 * 0.6;
    turn.delta += step;
    lastX = e.clientX;
    lastT = e.timeStamp;
    kick();
  };
  const up = (e: PointerEvent) => {
    if (start && e.pointerId !== start.id) return;
    start = null;
    if (turn.dragging) {
      const held = e.type !== "pointerup" || e.timeStamp - lastT > HELD_MS;
      turn.fling = held ? 0 : Math.max(-MAX_FLING, Math.min(MAX_FLING, speed));
      turn.dragging = false;
      delete host.dataset.turning;
      kick();
    }
  };

  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up);
  host.addEventListener("pointercancel", up);
  // Capture can be lost without a pointerup (the host leaves the page).
  host.addEventListener("lostpointercapture", up);
  return () => {
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerup", up);
    host.removeEventListener("pointercancel", up);
    host.removeEventListener("lostpointercapture", up);
    turn.dragging = false;
    turn.delta = 0;
    turn.fling = 0;
    delete host.dataset.turning;
  };
}

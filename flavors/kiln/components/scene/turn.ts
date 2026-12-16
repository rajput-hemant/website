import { kick } from "@/lib/scene/clock";

import type { Turn } from "./studio";

/** The pointer's turn of the pot, written by `bindTurn` and read each frame. */
export const turn: Turn = { delta: 0, dragging: false };

/**
 * Drag sideways over the stage to turn the pot on the shelf. A vertical
 * move is left to the page (the host is `touch-action: pan-y`), and there
 * is no wheel handler, so the stage never traps a scroll.
 */
export function bindTurn(host: HTMLElement) {
  let start: { x: number; y: number; id: number } | null = null;
  let lastX = 0;

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || start) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    lastX = e.clientX;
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
    turn.delta += ((e.clientX - lastX) / width) * Math.PI * 1.4;
    lastX = e.clientX;
    kick();
  };
  const up = (e: PointerEvent) => {
    if (start && e.pointerId !== start.id) return;
    start = null;
    if (turn.dragging) {
      turn.dragging = false;
      delete host.dataset.turning;
      kick();
    }
  };

  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up);
  host.addEventListener("pointercancel", up);
  return () => {
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerup", up);
    host.removeEventListener("pointercancel", up);
    turn.dragging = false;
    turn.delta = 0;
    delete host.dataset.turning;
  };
}

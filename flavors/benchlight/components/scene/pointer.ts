import { throwSwitch } from "@/flavors/benchlight/lib/neon/power";

import { kick } from "@/lib/scene/clock";
import { input } from "@/lib/scene/store";

/**
 * The hand over the bench, written by its listeners and read by the world
 * each frame (fixed fields: nothing is allocated per move or per frame).
 * A mouse or a pen carries a hand lamp over the bench; a click (a press
 * that did not wander) throws the transformer switch. A finger never
 * drags: a vertical swipe scrolls the page (touch-action: pan-y), and a
 * tap that never moved throws the switch.
 */
export type LampProbe = {
  /** Where the lamp is, the stage's own -1..1 (y up), and whether it is over. */
  x: number;
  y: number;
  inside: boolean;
};

export const lamp: LampProbe = { x: 0, y: 0, inside: false };

/** Pixels a press may wander and still count as a click or a tap. */
const CLICK_SLOP = 6;

const isTouch = (e: PointerEvent) =>
  e.pointerType !== "mouse" && e.pointerType !== "pen";

export function bindLamp(host: HTMLElement): () => void {
  let press: { id: number; x: number; y: number; moved: boolean } | null = null;

  const move = (e: PointerEvent) => {
    if (press && press.id === e.pointerId) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > CLICK_SLOP)
        press.moved = true;
    }
    if (isTouch(e)) return;
    const r = host.getBoundingClientRect();
    lamp.x = r.width ? ((e.clientX - r.left) / r.width) * 2 - 1 : 0;
    lamp.y = r.height ? 1 - ((e.clientY - r.top) / r.height) * 2 : 0;
    lamp.inside = true;
    input.movedAt = performance.now();
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const up = (e: PointerEvent) => {
    if (!press || press.id !== e.pointerId) return;
    const still =
      !press.moved &&
      Math.hypot(e.clientX - press.x, e.clientY - press.y) <= CLICK_SLOP;
    press = null;
    if (still) {
      throwSwitch();
      input.movedAt = performance.now();
    }
  };
  const cancel = () => {
    press = null;
  };
  const leave = (e: PointerEvent) => {
    if (isTouch(e)) return;
    lamp.inside = false;
    input.movedAt = performance.now();
    // Leaving the window from the stage sends no pointermove to wake the
    // sleeping clock, and the lamp has to go out.
    kick();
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
    lamp.inside = false;
    press = null;
  };
}

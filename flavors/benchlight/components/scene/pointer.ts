import { kick } from "@/lib/scene/clock";
import { input } from "@/lib/scene/store";

/**
 * The hand over the bench, written by its listeners and read by the world
 * each frame (fixed fields: nothing is allocated per move or per frame).
 * A mouse or a pen carries a hand lamp over the bench. The click or tap
 * that throws the switch is the stage's own (`PowerState`), so the drawn
 * bench answers it as well as the live one. A finger never drags: a
 * vertical swipe scrolls the page (touch-action: pan-y).
 */
export type LampProbe = {
  /** Where the lamp is, the stage's own -1..1 (y up), and whether it is over. */
  x: number;
  y: number;
  inside: boolean;
};

export const lamp: LampProbe = { x: 0, y: 0, inside: false };

const isTouch = (e: PointerEvent) =>
  e.pointerType !== "mouse" && e.pointerType !== "pen";

export function bindLamp(host: HTMLElement): () => void {
  const move = (e: PointerEvent) => {
    if (isTouch(e)) return;
    const r = host.getBoundingClientRect();
    lamp.x = r.width ? ((e.clientX - r.left) / r.width) * 2 - 1 : 0;
    lamp.y = r.height ? 1 - ((e.clientY - r.top) / r.height) * 2 : 0;
    lamp.inside = true;
    input.movedAt = performance.now();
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
  host.addEventListener("pointerleave", leave, { passive: true });
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.style.touchAction = "";
    lamp.inside = false;
  };
}

import { throwSwitch } from "@/flavors/benchlight/lib/neon/power";

/** Pixels a press may wander and still count as a click or a tap. */
export const CLICK_SLOP = 6;

/**
 * The bench's stage as the transformer switch: a click, or a tap that
 * never moved, throws it. Bound on the stage itself, not on the live
 * canvas, so the drawn bench answers the same click when the live one
 * has stepped down to its poster, with motion off, or without WebGL. A
 * swipe never throws it: the page scrolls (touch-action: pan-y).
 */
export function bindSwitch(stage: HTMLElement): () => void {
  let press: { id: number; x: number; y: number; moved: boolean } | null = null;
  const far = (e: PointerEvent) =>
    !!press &&
    Math.hypot(e.clientX - press.x, e.clientY - press.y) > CLICK_SLOP;
  const inside = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    return (
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    );
  };

  // While a press is down the window hears its end, wherever it lands: a
  // press let go off the stage ends there, and throws nothing.
  const end = () => {
    press = null;
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", end);
  };
  const up = (e: PointerEvent) => {
    if (!press || press.id !== e.pointerId) return;
    const still = !press.moved && !far(e) && inside(e);
    end();
    if (still) throwSwitch();
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    end();
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", end, { passive: true });
  };
  const move = (e: PointerEvent) => {
    if (press && press.id === e.pointerId && far(e)) press.moved = true;
  };
  // A drawing dragged off the stage would carry the press away with it.
  const dragstart = (e: DragEvent) => e.preventDefault();

  stage.style.touchAction = "pan-y";
  stage.style.userSelect = "none";
  stage.addEventListener("pointerdown", down, { passive: true });
  stage.addEventListener("pointermove", move, { passive: true });
  stage.addEventListener("dragstart", dragstart);
  return () => {
    stage.removeEventListener("pointerdown", down);
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("dragstart", dragstart);
    end();
    stage.style.touchAction = "";
    stage.style.userSelect = "";
  };
}

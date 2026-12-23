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

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const move = (e: PointerEvent) => {
    if (press && press.id === e.pointerId && far(e)) press.moved = true;
  };
  const up = (e: PointerEvent) => {
    if (!press || press.id !== e.pointerId) return;
    const still = !press.moved && !far(e);
    press = null;
    if (still) throwSwitch();
  };
  const cancel = () => {
    press = null;
  };

  stage.style.touchAction = "pan-y";
  stage.addEventListener("pointerdown", down, { passive: true });
  stage.addEventListener("pointermove", move, { passive: true });
  stage.addEventListener("pointerup", up, { passive: true });
  stage.addEventListener("pointercancel", cancel, { passive: true });
  return () => {
    stage.removeEventListener("pointerdown", down);
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", up);
    stage.removeEventListener("pointercancel", cancel);
    stage.style.touchAction = "";
    press = null;
  };
}

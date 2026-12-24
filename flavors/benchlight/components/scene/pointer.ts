import { CLICK_SLOP } from "@/flavors/benchlight/components/bench/stage-switch";
import { WALK } from "@/flavors/benchlight/lib/neon/view";

import { kick } from "@/lib/scene/clock";
import { input } from "@/lib/scene/store";

/**
 * The hand over the bench, written by its listeners and read by the world
 * each frame (fixed fields: nothing is allocated per move or per frame).
 * A mouse or a pen carries a hand lamp over the bench. The click or tap
 * that throws the switch is the stage's own (`PowerState`), so the drawn
 * bench answers it as well as the live one; a press dragged past a few
 * pixels walks the eye round the bench instead (`orbit`), and the stage's
 * own click rule already ignores a press that wandered. A finger walks
 * too, but only round, and only once it has gone clearly sideways
 * (`TOUCH_WALK`): a swipe that goes up or down first is the page's scroll
 * (touch-action: pan-y), and a tap is still the switch.
 */
export type LampProbe = {
  /** Where the lamp is, the stage's own -1..1 (y up), and whether it is over. */
  x: number;
  y: number;
  inside: boolean;
};

export const lamp: LampProbe = { x: 0, y: 0, inside: false };

/**
 * A mouse or pen dragged over the bench walks the eye round it: `yaw` turns
 * about the bench's normal, `pitch` leans the eye in or out, both radians,
 * and both go back to nothing when the hand lets go (the world eases them).
 */
export const orbit = { yaw: 0, pitch: 0, held: false };

/** Pixels a finger must go sideways, more than up or down, before it walks. */
export const TOUCH_WALK = 12;

/** The farthest the eye walks round, and leans, radians. */
const YAW = WALK.yaw;
const PITCH = WALK.pitch;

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

  // The walk: pressed on the bench, followed on the window, so a release
  // anywhere (or one never heard) ends it.
  let start: { x: number; y: number; id: number; touch: boolean } | null = null;
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || start) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, touch: isTouch(e) };
  };
  const walk = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    if (e.buttons === 0) {
      end();
      return;
    }
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!orbit.held) {
      if (start.touch) {
        // Up or down first: the page's scroll, not a walk.
        if (Math.abs(dy) > CLICK_SLOP && Math.abs(dy) >= Math.abs(dx)) {
          start = null;
          return;
        }
        if (Math.abs(dx) < TOUCH_WALK || Math.abs(dx) < Math.abs(dy) * 1.2) {
          return;
        }
        // Held from here, so the page does not take the rest of the swipe.
        if (host.isConnected) host.setPointerCapture(e.pointerId);
      } else if (Math.hypot(dx, dy) <= CLICK_SLOP) {
        return;
      }
    }
    orbit.held = true;
    const r = host.getBoundingClientRect();
    const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    orbit.yaw = clamp((-dx / Math.max(1, r.width)) * 1.4, YAW);
    // A finger walks only round: up and down stay the page's.
    orbit.pitch = start.touch
      ? 0
      : clamp((dy / Math.max(1, r.height)) * 0.8, PITCH);
    kick();
  };
  const end = (e?: PointerEvent) => {
    if (!start || (e && e.pointerId !== start.id)) return;
    start = null;
    if (e && host.hasPointerCapture(e.pointerId)) {
      host.releasePointerCapture(e.pointerId);
    }
    if (!orbit.held) return;
    orbit.held = false;
    orbit.yaw = 0;
    orbit.pitch = 0;
    kick();
  };
  const noDrag = (e: Event) => e.preventDefault();

  host.style.touchAction = "pan-y";
  host.style.userSelect = "none";
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  host.addEventListener("pointerdown", down);
  host.addEventListener("dragstart", noDrag);
  addEventListener("pointermove", walk, { passive: true });
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("dragstart", noDrag);
    removeEventListener("pointermove", walk);
    removeEventListener("pointerup", end);
    removeEventListener("pointercancel", end);
    host.style.touchAction = "";
    host.style.userSelect = "";
    lamp.inside = false;
    start = null;
    orbit.held = false;
    orbit.yaw = 0;
    orbit.pitch = 0;
  };
}

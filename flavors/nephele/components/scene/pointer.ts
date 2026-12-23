import { kick } from "@/lib/scene/clock";
import { input } from "@/lib/scene/store";

/** The most wind the pointer may raise, in stage widths a second. */
const MOST = 1.6;

type WindProbe = {
  /** Wind raised since the last frame, across and up. */
  x: number;
  y: number;
  /** Takes the waiting wind, once, into `out`; false when there was none. */
  take: (out: [number, number]) => boolean;
};

/**
 * The pointer over the sky, written by its listeners and read by the world
 * each frame. Moving across the sky is a gentle wind the way the pointer
 * went, as strong as the move was long; it needs no press. On touch only a
 * sideways drag blows (a vertical swipe still scrolls the page, with
 * touch-action: pan-y on the stage, and a tap raises nothing).
 */
export const wind: WindProbe = {
  x: 0,
  y: 0,
  take(out) {
    if (wind.x === 0 && wind.y === 0) return false;
    out[0] = wind.x;
    out[1] = wind.y;
    wind.x = 0;
    wind.y = 0;
    return true;
  },
};

const clamp = (v: number) => Math.max(-MOST, Math.min(MOST, v));

/**
 * Where the pointer is over the sky, for the eye and the stir: `u`, `v`
 * as shares of the stage (0..1 from its top left), whether a mouse is over
 * it (`over`: the eye turns to look round the cloud only for a hovering
 * pointer; a finger is the wind and the stir), and the stir the pointer's
 * moves have stored up since the world last took it. Leaving the stage
 * wakes the clock, so the eye and the stir settle back instead of
 * freezing where the pointer left them.
 */
export const look = {
  u: 0.5,
  v: 0.5,
  over: false,
  stir: 0,
  /** Takes the stir stored since the last frame. */
  takeStir(): number {
    const s = look.stir;
    look.stir = 0;
    return s;
  },
};

export function bindWind(host: HTMLElement): () => void {
  let last: { x: number; y: number; id: number } | null = null;
  const move = (e: PointerEvent) => {
    if (!last || last.id !== e.pointerId) {
      last = { x: e.clientX, y: e.clientY, id: e.pointerId };
      return;
    }
    const r = host.getBoundingClientRect();
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    last = { x: e.clientX, y: e.clientY, id: e.pointerId };
    if (!r.width || !r.height) return;
    // A finger blows only sideways; a mouse a little up and down as well.
    const touch = e.pointerType === "touch";
    wind.x = clamp(wind.x + (dx / r.width) * 1.5);
    if (!touch) wind.y = clamp(wind.y + (-dy / r.height) * 0.4);
    look.u = (e.clientX - r.left) / r.width;
    look.v = (e.clientY - r.top) / r.height;
    look.over = !touch;
    look.stir += Math.hypot(dx / r.width, touch ? 0 : dy / r.height);
    input.movedAt = performance.now();
  };
  const end = () => {
    last = null;
  };
  const leave = () => {
    last = null;
    if (!look.over) return;
    look.over = false;
    kick(2);
  };
  host.style.touchAction = "pan-y";
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  host.addEventListener("pointerup", end, { passive: true });
  host.addEventListener("pointercancel", end, { passive: true });
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("pointerup", end);
    host.removeEventListener("pointercancel", end);
    host.style.touchAction = "";
    end();
    wind.x = 0;
    wind.y = 0;
    look.over = false;
    look.stir = 0;
  };
}

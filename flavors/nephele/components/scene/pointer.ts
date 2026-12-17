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
    input.movedAt = performance.now();
  };
  const end = () => {
    last = null;
  };
  host.style.touchAction = "pan-y";
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", end, { passive: true });
  host.addEventListener("pointerup", end, { passive: true });
  host.addEventListener("pointercancel", end, { passive: true });
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", end);
    host.removeEventListener("pointerup", end);
    host.removeEventListener("pointercancel", end);
    host.style.touchAction = "";
    end();
    wind.x = 0;
    wind.y = 0;
  };
}

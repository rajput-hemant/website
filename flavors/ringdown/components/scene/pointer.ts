import { input } from "@/lib/scene/store";

/** A click's push, in figure units, and the most a drag may give. */
const CLICK = 0.38;
const MOST = 0.7;

type Push = readonly [number, number];

type ProbeState = {
  /** A push from the pointer, waiting for the next frame. */
  pending: [number, number] | null;
  /** Takes the waiting push, once. */
  take: () => Push | null;
};

/**
 * The pointer over the instrument, written by its listeners and read by
 * the world each frame. Dragging across it pushes the pen's pendulums the
 * way the drag went (across the card for one, along it for the other); a
 * click without a drag pushes them from the middle towards the pointer. On
 * touch a sideways drag pushes, and a vertical swipe still scrolls the
 * page (touch-action: pan-y on the stage).
 */
export const probe: ProbeState = {
  pending: null,
  take() {
    const push = probe.pending;
    probe.pending = null;
    return push;
  },
};

const clamp = (v: number) => Math.max(-MOST, Math.min(MOST, v));

export function bindProbe(host: HTMLElement): () => void {
  let start: { x: number; y: number; id: number } | null = null;
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    input.movedAt = performance.now();
  };
  const up = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    const r = host.getBoundingClientRect();
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    input.movedAt = performance.now();
    if (!r.width || !r.height) return;
    const scale = Math.min(r.width, r.height);
    if (Math.hypot(dx, dy) > 6) {
      probe.pending = [clamp((dx / scale) * 1.6), clamp((-dy / scale) * 1.6)];
      return;
    }
    // A tap on touch is how a scroll is stopped or a page is read: only a
    // drag pushes there, as the caption says.
    if (e.pointerType === "touch") return;
    const u = (e.clientX - r.left) / r.width - 0.5;
    const v = (e.clientY - r.top) / r.height - 0.5;
    const len = Math.hypot(u, v) || 1;
    probe.pending = [(u / len) * CLICK, (-v / len) * CLICK];
  };
  const cancel = () => {
    start = null;
  };
  host.style.touchAction = "pan-y";
  host.addEventListener("pointerdown", down, { passive: true });
  host.addEventListener("pointerup", up, { passive: true });
  host.addEventListener("pointercancel", cancel, { passive: true });
  return () => {
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointerup", up);
    host.removeEventListener("pointercancel", cancel);
    host.style.touchAction = "";
    cancel();
    probe.pending = null;
  };
}

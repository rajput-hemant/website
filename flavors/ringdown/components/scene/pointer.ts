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
  const inside = (e: PointerEvent, r: DOMRect) =>
    e.clientX >= r.left &&
    e.clientX <= r.right &&
    e.clientY >= r.top &&
    e.clientY <= r.bottom;
  const end = () => {
    start = null;
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    end();
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    input.movedAt = performance.now();
    // The release is heard wherever it lands, so a press let go off the
    // stage ends here and never leaves a gesture open for the next hover.
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", cancel, { passive: true });
  };
  function up(e: PointerEvent) {
    if (!start || e.pointerId !== start.id) return;
    const r = host.getBoundingClientRect();
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    end();
    input.movedAt = performance.now();
    if (!r.width || !r.height) return;
    // Let go off the instrument: the press is withdrawn, like a button's.
    if (!inside(e, r)) return;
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
  }
  function cancel() {
    end();
  }
  // A press here is a push, never a text selection or a native drag.
  const noDrag = (e: DragEvent) => e.preventDefault();
  host.style.touchAction = "pan-y";
  host.style.userSelect = "none";
  host.style.webkitUserSelect = "none";
  host.addEventListener("pointerdown", down, { passive: true });
  host.addEventListener("dragstart", noDrag);
  return () => {
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("dragstart", noDrag);
    host.style.touchAction = "";
    host.style.userSelect = "";
    host.style.webkitUserSelect = "";
    end();
    probe.pending = null;
  };
}

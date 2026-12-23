import { pushFrom } from "@/flavors/ringdown/lib/harmonograph/push";

import { input } from "@/lib/scene/store";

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

export function bindProbe(host: HTMLElement): () => void {
  let start: { x: number; y: number; id: number } | null = null;
  const end = () => {
    start = null;
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("pointermove", move);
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
    window.addEventListener("pointermove", move, { passive: true });
  };
  function up(e: PointerEvent) {
    if (!start || e.pointerId !== start.id) return;
    const from = start;
    end();
    input.movedAt = performance.now();
    // Let go off the instrument, or a tap on touch: no push (push.ts).
    const push = pushFrom(
      host.getBoundingClientRect(),
      from,
      e.clientX,
      e.clientY,
      e.pointerType
    );
    if (push) probe.pending = push;
  }
  function move(e: PointerEvent) {
    // A move with no button down: the release was lost, end the gesture.
    if (start && e.pointerId === start.id && e.buttons === 0) end();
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

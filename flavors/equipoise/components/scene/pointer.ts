import { input } from "@/lib/scene/store";

type PointerState = {
  /** Frame position, 0..1 across and down. */
  u: number;
  v: number;
  /** A fine pointer is over the frame. */
  inside: boolean;
  /** performance.now() of the last move. */
  movedAt: number;
  /** A click landed on the frame and has not been handled yet. */
  clicked: boolean;
  /** The frame element, for its cursor. */
  host: HTMLElement | null;
};

/**
 * The pointer over the mobile's frame, written by the slot's listeners
 * (scene-root.tsx) and read by the world each frame. Hover only: the frame
 * never captures the pointer, prevents a default or listens to touch moves,
 * so a swipe over it always scrolls the page.
 */
export const pointer: PointerState = {
  u: 0.5,
  v: 0.5,
  inside: false,
  movedAt: 0,
  clicked: false,
  host: null,
};

/** Wakes the shared clock, which sleeps unless something moved lately. */
function wake() {
  const now = performance.now();
  pointer.movedAt = now;
  input.movedAt = now;
}

export function bindPointer(host: HTMLElement): () => void {
  pointer.host = host;
  const place = (e: PointerEvent | MouseEvent) => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    pointer.u = (e.clientX - r.left) / r.width;
    pointer.v = (e.clientY - r.top) / r.height;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    place(e);
    pointer.inside = true;
    wake();
  };
  const leave = () => {
    pointer.inside = false;
    wake();
  };
  const click = (e: MouseEvent) => {
    place(e);
    pointer.clicked = true;
    wake();
  };
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  host.addEventListener("click", click);
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("click", click);
    host.style.cursor = "";
    if (pointer.host === host) pointer.host = null;
    pointer.inside = false;
    pointer.clicked = false;
  };
}

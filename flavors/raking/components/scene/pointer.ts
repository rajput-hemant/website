import { input } from "@/lib/scene/store";

type RakeState = {
  /** Plate position, 0..1 across and down. */
  u: number;
  v: number;
  /** A pointer is over the plate and has moved since the last frame. */
  moved: boolean;
  /** A button or a finger is down: the rake bites deeper. */
  pressed: boolean;
  /** The stroke restarts here: no line from the last position. */
  lifted: boolean;
  /** performance.now() of the last move. */
  movedAt: number;
};

/**
 * The rake: the pointer over the plate, written by its listeners and read
 * by the world each frame. A mouse rakes lightly as it passes and deeply
 * while a button is held; a finger rakes while it drags, and a vertical
 * swipe still scrolls the page (touch-action: pan-y on the plate).
 */
export const rake: RakeState = {
  u: 0.5,
  v: 0.5,
  moved: false,
  pressed: false,
  lifted: true,
  movedAt: 0,
};

function wake() {
  const now = performance.now();
  rake.movedAt = now;
  input.movedAt = now;
}

export function bindRake(host: HTMLElement): () => void {
  const place = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    rake.u = (e.clientX - r.left) / r.width;
    rake.v = (e.clientY - r.top) / r.height;
    return true;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch" && !rake.pressed) return;
    if (!place(e)) return;
    rake.moved = true;
    wake();
  };
  const up = () => {
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    if (!rake.pressed) return;
    rake.pressed = false;
    rake.lifted = true;
    wake();
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    rake.pressed = true;
    rake.lifted = true;
    if (place(e)) rake.moved = true;
    // A release off the plate still lifts the rake: the window hears it.
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    wake();
  };
  // The gravel is raked, never selected or dragged away as an image.
  const noDrag = (e: DragEvent) => e.preventDefault();
  const leave = (e: PointerEvent) => {
    if (e.pointerType !== "touch") rake.pressed = false;
    rake.lifted = true;
    wake();
  };
  host.style.touchAction = "pan-y";
  host.style.userSelect = "none";
  host.style.webkitUserSelect = "none";
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerdown", down, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  host.addEventListener("dragstart", noDrag);
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("dragstart", noDrag);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    host.style.touchAction = "";
    host.style.userSelect = "";
    host.style.webkitUserSelect = "";
    rake.pressed = false;
    rake.moved = false;
    rake.lifted = true;
  };
}

/*
 * Whether a stroke is in the gravel: held from the first stroke until the
 * map has settled clear. The world writes it; the performance sampler is
 * held while it is true, so a weak GPU is judged on the still garden, not
 * on the gesture's burst of uploads.
 */
let raking = false;
const rakingListeners = new Set<() => void>();

export function setRaking(next: boolean) {
  if (next === raking) return;
  raking = next;
  for (const listener of rakingListeners) listener();
}

export const isRaking = () => raking;

export function onRaking(listener: () => void): () => void {
  rakingListeners.add(listener);
  return () => {
    rakingListeners.delete(listener);
  };
}

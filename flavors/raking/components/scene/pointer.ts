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
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    rake.pressed = true;
    rake.lifted = true;
    if (place(e)) rake.moved = true;
    wake();
  };
  const up = () => {
    rake.pressed = false;
    wake();
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType !== "touch") rake.pressed = false;
    rake.lifted = true;
    wake();
  };
  host.style.touchAction = "pan-y";
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerdown", down, { passive: true });
  host.addEventListener("pointerup", up, { passive: true });
  host.addEventListener("pointercancel", up, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointerup", up);
    host.removeEventListener("pointercancel", up);
    host.removeEventListener("pointerleave", leave);
    host.style.touchAction = "";
    rake.pressed = false;
    rake.moved = false;
    rake.lifted = true;
  };
}

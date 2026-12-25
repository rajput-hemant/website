import { kick } from "@/lib/scene/clock";

type ProbeState = {
  /** Plate position, 0..1 across and down. */
  u: number;
  v: number;
  /** A pointer is over the plate. */
  inside: boolean;
  /** Plate distance travelled since the frame last read it. */
  travel: number;
  /** A mouse button is held: the field loosens instead of tightening. */
  pressed: boolean;
  /**
   * A finger resting on the picture: it bends the field where it rests,
   * as a passing mouse does (a finger's drag turns the camera or scrolls).
   */
  held: boolean;
};

/**
 * The pointer over the plate, written by its listeners and read by the
 * world each frame. Moving a mouse across the chamber bends the field
 * under it, and the spirals there tighten; holding a button loosens them.
 * On touch, a drag bends it, a finger resting still for a moment bends it
 * where it rests, and a vertical swipe still scrolls the page
 * (touch-action: pan-y on the plate).
 */
export const probe: ProbeState = {
  u: 0.5,
  v: 0.5,
  inside: false,
  travel: 0,
  pressed: false,
  held: false,
};

/** How long a finger rests before it bends the field, ms. */
const HOLD_MS = 280;
/** How far it may wander and still be resting, px. */
const HOLD_SLOP = 8;

/**
 * Whether a world reads the probe (the plate's chamber does, a single
 * event's reconstruction does not). Only then does pointer input ask the
 * clock for frames: a frame per move, which the bend and the camera's
 * drift extend for exactly as long as they move (`settle`), and no longer.
 * The shared pointer grace (`input.movedAt`) would keep the clock drawing
 * the same picture for a second after every move.
 */
let wanted = false;

export function setProbeWanted(next: boolean) {
  wanted = next;
}

const ask = () => {
  if (wanted) kick();
};

export function bindProbe(host: HTMLElement): () => void {
  let touchDown = false;
  let holdTimer = 0;
  let holdFrom = { x: 0, y: 0 };
  const unhold = () => {
    window.clearTimeout(holdTimer);
    holdTimer = 0;
    if (!probe.held) return;
    probe.held = false;
    ask();
  };
  const place = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const u = (e.clientX - r.left) / r.width;
    const v = (e.clientY - r.top) / r.height;
    if (probe.inside)
      probe.travel += Math.hypot(
        u - probe.u,
        (v - probe.v) / (r.width / r.height)
      );
    probe.u = u;
    probe.v = v;
    probe.inside = true;
    ask();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch" && !touchDown) return;
    // A finger that moves is dragging or scrolling, not resting.
    if (
      e.pointerType === "touch" &&
      Math.hypot(e.clientX - holdFrom.x, e.clientY - holdFrom.y) > HOLD_SLOP
    )
      unhold();
    // A held button released where the plate never heard it: a lost release.
    if (probe.pressed && e.buttons === 0) probe.pressed = false;
    place(e);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (e.pointerType === "touch") {
      touchDown = true;
      probe.inside = false;
      holdFrom = { x: e.clientX, y: e.clientY };
      window.clearTimeout(holdTimer);
      holdTimer = window.setTimeout(() => {
        holdTimer = 0;
        if (!touchDown) return;
        probe.held = true;
        ask();
      }, HOLD_MS);
    } else probe.pressed = true;
    place(e);
  };
  const up = (e: PointerEvent) => {
    probe.pressed = false;
    if (e.pointerType === "touch") {
      touchDown = false;
      probe.inside = false;
      unhold();
    }
    ask();
  };
  const leave = () => {
    probe.pressed = false;
    probe.inside = false;
    touchDown = false;
    unhold();
    // Leaving the window from the plate sends no pointermove to wake the
    // sleeping clock, and the chamber has to drift back to centre.
    ask();
  };
  // A release off the plate ends the hold too.
  const release = () => {
    if (!probe.pressed) return;
    probe.pressed = false;
    ask();
  };
  const noDrag = (e: DragEvent) => e.preventDefault();
  // A resting finger is bending the field, not asking for a menu.
  const noMenu = (e: Event) => {
    if (probe.held) e.preventDefault();
  };
  host.style.touchAction = "pan-y";
  host.style.userSelect = "none";
  host.style.webkitUserSelect = "none";
  host.addEventListener("dragstart", noDrag);
  host.addEventListener("contextmenu", noMenu);
  window.addEventListener("pointerup", release, { passive: true });
  window.addEventListener("pointercancel", release, { passive: true });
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
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    host.removeEventListener("dragstart", noDrag);
    host.removeEventListener("contextmenu", noMenu);
    host.style.touchAction = "";
    host.style.userSelect = "";
    host.style.webkitUserSelect = "";
    leave();
    probe.travel = 0;
  };
}

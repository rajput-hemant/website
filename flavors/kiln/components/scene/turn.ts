import { currentLift, level, setLift } from "@/flavors/kiln/lib/look";

import { kick } from "@/lib/scene/clock";

import type { Turn } from "./studio";

/** The pointer's turn of the pot, written by `bindTurn` and read each frame. */
export const turn: Turn = { delta: 0, dragging: false, fling: 0, lift: 0 };

/** How fast a coasting pot slows, per second (the studio's drag). */
export const COAST_DRAG = 3.2;

/**
 * Turns the pot by `radians` from the keyboard: a glide that coasts that
 * far and stops, or with motion off a step.
 */
export function turnBy(radians: number, glide: boolean) {
  // A key's turn is the same short burst as a hand's: the sampler rests
  // through it (held, then let go at once, which rests it a while longer).
  for (const listener of spinListeners) listener(true);
  if (glide) turn.fling = radians * COAST_DRAG;
  else turn.delta += radians;
  kick();
  for (const listener of spinListeners) listener(false);
}

const spinListeners = new Set<(held: boolean) => void>();

/**
 * Called with true as a hand takes hold of the pot and starts to turn it,
 * and with false as it lets go.
 */
export function onSpin(listener: (held: boolean) => void) {
  spinListeners.add(listener);
  return () => {
    spinListeners.delete(listener);
  };
}

/** A release later than this after the last move is a hold, not a fling. */
const HELD_MS = 80;
/** The fastest a fling spins the pot, radians a second. */
const MAX_FLING = 14;
/** A tilt let go this near the catalogue's angle settles on it. */
const LEVEL_SNAP = 0.05;
/** How far a press travels before it takes hold of the pot, px. */
const HOLD_PX = 6;
/**
 * How far a hand moves up or down before the view tilts, px: a sideways
 * turn wobbles a little, and that should not tip the view.
 */
const TILT_DEAD = 12;
/** The tilt per stage height dragged, radians. */
const TILT_GAIN = 1.6;

/**
 * One press handles the pot. Sideways turns it on the shelf; with a mouse
 * or pen, down tilts the view to look into the pot and up brings the eye
 * down to its own height, in the same press, so it can be turned while
 * looked into. The tilt holds where it is let go (`setLift`). A finger's
 * vertical move is left to the page (the host is `touch-action: pan-y`;
 * the stage's "Look inside" button tilts for a finger), and there is no
 * wheel handler, so the stage never traps a scroll. Holding still lets the
 * clock sleep; letting go mid-move flings the pot, which slows to a stop.
 */
export function bindTurn(host: HTMLElement) {
  let start: { x: number; y: number; id: number; lift: number } | null = null;
  let lastX = 0;
  let lastT = 0;
  /** The pointer's smoothed speed, radians a second. */
  let speed = 0;
  /** A mouse or pen: it may tilt as well as turn; a finger only turns. */
  let fine = false;
  let tilted = false;

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || start) return;
    start = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      lift: currentLift(),
    };
    fine = e.pointerType !== "touch";
    tilted = false;
    lastX = e.clientX;
    lastT = e.timeStamp;
    speed = 0;
    turn.fling = 0;
  };
  const move = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    // Nothing held: a release we did not hear ends the turn here.
    if (e.buttons === 0) {
      up(e);
      return;
    }
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!turn.dragging) {
      if (fine) {
        if (Math.hypot(dx, dy) < HOLD_PX) return;
      } else {
        // A finger going up or down scrolls the page.
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          start = null;
          return;
        }
        if (Math.abs(dx) < HOLD_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      }
      turn.dragging = true;
      host.setPointerCapture(e.pointerId);
      host.dataset.turning = "";
      for (const listener of spinListeners) listener(true);
    }
    if (fine) {
      const past = Math.max(0, Math.abs(dy) - TILT_DEAD) * Math.sign(dy);
      if (past !== 0 && !tilted) {
        tilted = true;
        host.dataset.tilting = "";
      }
      if (tilted) {
        const height = host.clientHeight || 1;
        setLift(start.lift + (past / height) * TILT_GAIN);
      }
    }
    const width = host.clientWidth || 1;
    const step = ((e.clientX - lastX) / width) * Math.PI * 1.4;
    const ms = e.timeStamp - lastT;
    if (ms > 0) speed = speed * 0.4 + (step / ms) * 1000 * 0.6;
    turn.delta += step;
    lastX = e.clientX;
    lastT = e.timeStamp;
    kick();
  };
  function up(e: PointerEvent) {
    if (start && e.pointerId !== start.id) return;
    start = null;
    if (tilted) {
      tilted = false;
      delete host.dataset.tilting;
      // Let go near the catalogue's angle, it settles there.
      if (Math.abs(currentLift()) < LEVEL_SNAP) level();
    }
    if (turn.dragging) {
      const held = e.type !== "pointerup" || e.timeStamp - lastT > HELD_MS;
      turn.fling = held ? 0 : Math.max(-MAX_FLING, Math.min(MAX_FLING, speed));
      turn.dragging = false;
      delete host.dataset.turning;
      kick();
      for (const listener of spinListeners) listener(false);
    }
  }
  const noDrag = (e: Event) => e.preventDefault();

  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", move);
  // On the window, so a press released off the stage still ends the turn.
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
  // Capture can be lost without a pointerup (the host leaves the page).
  host.addEventListener("lostpointercapture", up);
  host.addEventListener("dragstart", noDrag);
  host.style.userSelect = "none";
  return () => {
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    host.removeEventListener("lostpointercapture", up);
    host.removeEventListener("dragstart", noDrag);
    host.style.userSelect = "";
    if (turn.dragging) {
      for (const listener of spinListeners) listener(false);
    }
    turn.dragging = false;
    turn.delta = 0;
    turn.fling = 0;
    level();
    delete host.dataset.turning;
    delete host.dataset.tilting;
  };
}

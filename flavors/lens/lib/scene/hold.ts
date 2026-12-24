/**
 * The glass in the visitor's hand: how far it has been dragged from its
 * place on the bench, in CSS pixels (+y down, as the page reads), and
 * whether it is held. The bench's grip writes it; the live glass reads it
 * every frame it is awake and the drawn lens reads the same offset as CSS
 * variables, so both move together. Released, the glass goes home.
 */
export type Hold = { x: number; y: number; held: boolean };

const state: Hold = { x: 0, y: 0, held: false };
const listeners = new Set<() => void>();

/** The current hold; read it, never write it. */
export const hold: Readonly<Hold> = state;

export function setHold(x: number, y: number, held: boolean) {
  if (state.x === x && state.y === y && state.held === held) return;
  state.x = x;
  state.y = y;
  state.held = held;
  for (const listener of listeners) listener();
}

export function onHold(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** How much of the glass may leave the plate at its edges, as a share of its size. */
export const OVERHANG = 0.18;

/**
 * Keeps a drag inside the bench: the glass (`glassW` by `glassH`, centred
 * at `home`, an offset from the bench's centre) may hang `OVERHANG` of
 * itself past any edge of the `benchW` by `benchH` bench, no more.
 */
export function clampHold(
  x: number,
  y: number,
  bench: { width: number; height: number },
  glass: { width: number; height: number },
  home: { x: number; y: number } = { x: 0, y: 0 }
): { x: number; y: number } {
  const roomX = Math.max(
    0,
    (bench.width - glass.width) / 2 + glass.width * OVERHANG
  );
  const roomY = Math.max(
    0,
    (bench.height - glass.height) / 2 + glass.height * OVERHANG
  );
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, v));
  return {
    x: clamp(x, -roomX - home.x, roomX - home.x),
    y: clamp(y, -roomY - home.y, roomY - home.y),
  };
}

/** Whether a point (from the glass's centre, in px) lies on a `width` by `height` oval glass. */
export function onGlass(
  dx: number,
  dy: number,
  width: number,
  height: number
): boolean {
  if (width <= 0 || height <= 0) return false;
  const u = dx / (width / 2);
  const v = dy / (height / 2);
  return u * u + v * v <= 1;
}

/** A box on the page, in CSS pixels. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** Space kept between the glass's foot and a box it must stay above, in px. */
const CLEARANCE = 8;

/**
 * Keeps the glass above the boxes it must not pass under (the home's slide
 * tray): given its centre (`cx`, `cy`) and size, returns the lowest centre
 * at or above `cy` at which the oval's foot clears every box it overlaps
 * sideways by `CLEARANCE`, however far down it was carried. A box the
 * glass does not overlap sideways changes nothing.
 */
export function liftClear(
  cx: number,
  cy: number,
  glass: { width: number; height: number },
  boxes: readonly Box[]
): number {
  const a = glass.width / 2;
  const b = glass.height / 2;
  if (a <= 0 || b <= 0) return cy;
  let y = cy;
  for (const box of boxes) {
    // The oval's foot, where it is lowest over the box.
    const nearest = Math.min(box.right, Math.max(box.left, cx));
    const u = (nearest - cx) / a;
    if (Math.abs(u) >= 1) continue;
    const foot = b * Math.sqrt(1 - u * u);
    y = Math.min(y, box.top - CLEARANCE - foot);
  }
  return y;
}

/** The spring the let-go glass settles home on: a soft stop, a little past home and back. */
const SETTLE_K = 110;
const SETTLE_C = 15;
/** The most a throw carries into the settle, px per second. */
export const THROW_MAX = 1200;

/** One axis of the glass settling home: where it is and how fast it moves. */
export type Settling = { x: number; v: number };

/**
 * Steps a let-go glass one frame (`dt` seconds, at most a twentieth) along
 * its spring toward `goal`, in place. It keeps the speed it was thrown
 * with, carries a little past home and comes back, then lands exactly on
 * `goal` with no speed left, so the scene can sleep.
 */
export function settleStep(p: Settling, goal: number, dt: number): void {
  const a = -SETTLE_K * (p.x - goal) - SETTLE_C * p.v;
  p.v += a * dt;
  p.x += p.v * dt;
  if (Math.abs(p.x - goal) < 0.1 && Math.abs(p.v) < 4) {
    p.x = goal;
    p.v = 0;
  }
}

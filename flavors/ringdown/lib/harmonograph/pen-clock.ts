/**
 * The page's own drawing has one clock, whoever draws it. The poster (the
 * engraving) starts it when the page opens and inks the card on it; the
 * live scene picks it up where the poster has got to, and while the scene
 * draws it writes its time back here. If the scene steps down to the
 * poster mid-figure, the poster carries on from that time. A hover, a
 * push or a dial setting ends the page's drawing (`penDone`): the poster
 * then shows the figure whole.
 */

/** Swings a second at the start, and once the drawing hurries. */
export const RATE_START = 1.6;
export const RATE_FAST = 7.5;
/** Seconds before the drawing starts to hurry, and until it is at full pace. */
export const HURRY_FROM = 2.5;
export const HURRY_TO = 7;

/**
 * Swings drawn `seconds` after the pen went down: 1.6 a second at first,
 * easing (smoothstep) to 7.5 a second between 2.5 s and 7 s. The integral
 * of the rate, in closed form, so the poster and the scene agree exactly.
 */
export function swingsAfter(seconds: number): number {
  const e = Math.max(0, seconds);
  const span = HURRY_TO - HURRY_FROM;
  const gain = RATE_FAST - RATE_START;
  const x = Math.min(1, Math.max(0, (e - HURRY_FROM) / span));
  // ∫ smoothstep(u) du from 0 to x is x³ - x⁴ / 2.
  const ramp = span * (x * x * x - (x * x * x * x) / 2);
  const after = Math.max(0, e - HURRY_TO);
  return RATE_START * e + gain * (ramp + after);
}

/** Seconds until `swings` swings are drawn: the inverse of {@link swingsAfter}. */
export function secondsFor(swings: number): number {
  let lo = 0;
  let hi = 4;
  while (swingsAfter(hi) < swings && hi < 1e4) hi *= 2;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (swingsAfter(mid) < swings) lo = mid;
    else hi = mid;
  }
  return hi;
}

/**
 * The longest a drawing may take, in seconds. A long figure (a featured
 * project of many years runs to 90 swings, about 16 s at the pace above)
 * is drawn on the same curve, sped up to land in this time, so the pen
 * never holds the page's frames for long.
 */
export const DRAW_MAX = 8;

/** Seconds a figure of `swings` takes to draw: its natural time, at most DRAW_MAX. */
export const drawSeconds = (swings: number) =>
  Math.min(secondsFor(swings), DRAW_MAX);

/**
 * Swings drawn `seconds` after the pen went down on a figure of `swings`:
 * {@link swingsAfter}, sped up as {@link drawSeconds} asks. Never more
 * than `swings`.
 */
export function drawnAfter(seconds: number, swings: number): number {
  if (!(swings > 0)) return 0;
  const pace = secondsFor(swings) / drawSeconds(swings);
  return Math.min(swings, swingsAfter(seconds * pace));
}

type Listener = () => void;

let page = "";
/** performance.now() at the pen's start, while the poster runs the clock. */
let since = 0;
let posterHolds = false;
/** The scene's own time while it holds the clock. */
let held = 0;
let done = false;
const listeners = new Set<Listener>();

const now = () =>
  typeof performance === "undefined" ? Date.now() : performance.now();

/** A page opens: its drawing starts from a blank card. */
export function posterStarts(key: string) {
  page = key;
  done = false;
  since = now();
  posterHolds = true;
}

/** The poster starts (or resumes) the page's drawing at `seconds`. */
export function posterRuns(key: string, seconds: number) {
  if (key !== page) {
    page = key;
    done = false;
  }
  since = now() - seconds * 1000;
  posterHolds = true;
}

/** Where the page's drawing has got to, in seconds; null once it is done. */
export function penSeconds(key: string): number | null {
  if (key !== page || done) return null;
  return posterHolds ? (now() - since) / 1000 : held;
}

/**
 * The scene takes the clock for its board: the seconds the poster has
 * drawn, or null when the page's drawing is not running (or is done).
 */
export function sceneTakes(key: string): number | null {
  const at = penSeconds(key);
  if (at === null) return null;
  posterHolds = false;
  held = at;
  return at;
}

/** The scene's time on the page's drawing, once a frame. Allocates nothing. */
export function sceneHolds(seconds: number) {
  held = seconds;
}

/**
 * The drawing on board `key` is over (finished, or replaced by another
 * figure). Another board's word is ignored: a scene still on the last page
 * cannot end this one's drawing.
 */
export function penDone(key: string) {
  if (done || key !== page) return;
  done = true;
  for (const listener of listeners) listener();
}

export const penIsDone = (key: string) => key !== page || done;

export function onPenDone(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** For tests: forget the page. */
export function resetPenClock() {
  page = "";
  since = 0;
  posterHolds = false;
  held = 0;
  done = false;
}

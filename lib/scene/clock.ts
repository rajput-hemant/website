import { gsap } from "gsap";

import { input, sceneStore } from "./store";

type Render = (seconds: number) => void;

const POINTER_AWAKE_MS = 1200;

let render: Render | null = null;
let tweens = 0;
let frames = 0;
let settling = false;
let lastY = Number.NaN;
let asleepSince = 0;
const after: (() => void)[] = [];

export const motionOn = () => document.documentElement.dataset.motion === "on";

/**
 * Sleep mode (`startClock(render, { sleep: true })`): the tick leaves the
 * GSAP ticker while the clock is asleep, so an idle page runs no frame
 * callback at all and GSAP's own loop stops once nothing else needs it.
 * Anything that can wake the clock puts the tick back: `kick`, `tween`,
 * scroll, pointer, wheel, touch, key and tilt input, and any scene store
 * change. Without it the tick stays on the ticker and checks every frame.
 */
let sleeps = false;
let ticking = false;
let wakeQueued = 0;

/**
 * GSAP's ticker checks whether it may sleep only every `autoSleep` frames,
 * 120 by default: up to two seconds of empty frames after the tick leaves
 * it. A sleeping clock has it check every frame instead. The ticker still
 * never sleeps while a tween runs or another callback (a smooth scroll)
 * rides it, and anything that needs it again wakes it.
 */
const TICKER_AUTO_SLEEP = 1;

/**
 * Whether the session has a stage that could draw: a world attached and
 * live, on screen, not paused for a foreign canvas, and not stepped down to
 * its poster. The same session state `awake` checks before each frame.
 */
function canDraw() {
  const { live, visible, paused, tier } = sceneStore.getState();
  return live && visible && paused === 0 && tier > 0;
}

function addTick() {
  wakeQueued = 0;
  if (ticking || !render) return;
  ticking = true;
  gsap.ticker.add(tick);
}

function removeTick() {
  if (!ticking) return;
  ticking = false;
  gsap.ticker.remove(tick);
}

/**
 * Puts a sleeping tick back on the ticker. Added from a frame callback, not
 * from the caller's stack: adding to a ticker that has gone to sleep runs a
 * tick at once, which would render inside an event handler or a React
 * commit. A no-op while nothing could draw (no live stage, or a stage
 * stepped down to its poster): the store change that brings a stage back
 * wakes it, and frames asked for meanwhile are kept.
 */
function wake() {
  if (!sleeps || ticking || wakeQueued || !render || !canDraw()) return;
  wakeQueued = requestAnimationFrame(addTick);
}

/** Requests at least `n` more frames. */
export function kick(n = 1) {
  frames = Math.max(frames, n);
  wake();
}

/** The frame loop reports whether damped values are still converging. */
export function settle(moving: boolean) {
  settling = moving;
}

export function afterNextFrame(callback: () => void) {
  after.push(callback);
  kick();
}

function awake(now: number) {
  const y = window.scrollY;
  const scrolled = y !== lastY;
  lastY = y;
  const { live, visible, paused } = sceneStore.getState();
  if (!render || !live || !visible || paused) return false;
  return (
    tweens > 0 ||
    frames > 0 ||
    settling ||
    scrolled ||
    now - input.movedAt < POINTER_AWAKE_MS
  );
}

function tick() {
  const now = performance.now();
  if (!awake(now)) {
    asleepSince ||= now;
    if (sleeps) removeTick();
    return;
  }
  if (asleepSince && now - asleepSince > 300) {
    sceneStore.setState((s) => ({ wake: s.wake + 1 }));
  }
  asleepSince = 0;
  if (frames > 0) frames--;
  renderNow(now);
}

let scene = 0;
let lastNow = 0;

/**
 * Renders one frame now, e.g. right after attaching the canvas. Scene time
 * steps at most 1/30s per frame, so waking from sleep never jumps.
 */
export function renderNow(now = performance.now()) {
  scene += Math.min((now - lastNow) / 1000, 1 / 30);
  lastNow = now;
  render?.(scene);
  for (const callback of after.splice(0)) callback();
}

export type ClockOptions = {
  /**
   * Take the tick off the GSAP ticker while asleep (see `wake`). Opt-in per
   * edition; without it the tick checks the awake rules every frame.
   */
  sleep?: boolean;
};

/** Input that can wake the clock: listened for on the window, capture and passive. */
const WAKE_EVENTS: readonly (keyof WindowEventMap)[] = [
  "scroll",
  "pointermove",
  "pointerdown",
  "pointerup",
  "wheel",
  "touchstart",
  "touchmove",
  "keydown",
  "deviceorientation",
];

function listenForWake(): () => void {
  const listener = { capture: true, passive: true };
  for (const type of WAKE_EVENTS) addEventListener(type, wake, listener);
  const offStore = sceneStore.subscribe(wake);
  return () => {
    for (const type of WAKE_EVENTS) removeEventListener(type, wake, listener);
    offStore();
  };
}

export function startClock(fn: Render, options: ClockOptions = {}) {
  render = fn;
  sleeps = options.sleep === true;
  const offWake = sleeps ? listenForWake() : null;
  // GSAP defaults it to 120 frames.
  const { autoSleep = 120 } = gsap.config();
  if (sleeps) gsap.config({ autoSleep: TICKER_AUTO_SLEEP });
  addTick();
  return () => {
    offWake?.();
    if (sleeps) gsap.config({ autoSleep });
    cancelAnimationFrame(wakeQueued);
    wakeQueued = 0;
    removeTick();
    sleeps = false;
    render = null;
  };
}

/**
 * A GSAP tween that keeps the clock awake while it runs. Instant with motion off.
 * The caller's own onComplete and onInterrupt still run, after the clock is released.
 */
export function tween(target: object, vars: gsap.TweenVars) {
  const { onComplete, onInterrupt, ...rest } = vars;
  let done = false;
  const release = () => {
    if (done) return;
    done = true;
    tweens--;
  };
  tweens++;
  kick();
  return gsap.to(target, {
    duration: 1.1,
    ease: "expo.out",
    overwrite: "auto",
    ...rest,
    ...(motionOn() ? {} : { duration: 0 }),
    onComplete: () => {
      release();
      onComplete?.();
    },
    onInterrupt: () => {
      release();
      onInterrupt?.();
    },
  });
}

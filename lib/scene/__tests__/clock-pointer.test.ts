// @vitest-environment jsdom
import { gsap } from "gsap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startClock } from "../clock";
import { attachScene } from "../dom";
import { input, sceneStore } from "../store";

/** The slot's IntersectionObserver, which `attachScene` creates. */
class FakeIO {
  static last: FakeIO | null = null;
  constructor(
    readonly callback: (entries: { isIntersecting: boolean }[]) => void
  ) {
    FakeIO.last = this;
  }
  observe() {}
  disconnect() {}
}

class FakeRO {
  observe() {}
  disconnect() {}
}

const render = vi.fn();
const queued: FrameRequestCallback[] = [];
// Callbacks added to the ticker since the spies went on: the clock's tick.
const on = new Set<gsap.TickerCallback>();
let stop = () => {};
let detach = () => {};
let host: HTMLElement;
let elsewhere: HTMLElement;
/**
 * What `performance.now()` reads: moved only by `frames`, so a stall on a
 * loaded machine cannot outlast the clock's pointer grace mid-test.
 */
let now = 0;

/** GSAP's default ticker frame rate, put back after each test. */
const GSAP_FPS = 240;
/**
 * Adding a tick to a sleeping GSAP ticker dispatches a frame at once when
 * more than one frame's time has passed on the wall clock since the last
 * frame (1/240 s at the default rate). On a loaded machine that happens
 * between two lines of a test, and the wake draws a frame the test did not
 * run. At this rate a frame is a thousand seconds long, so the ticker
 * draws only the frames `frames` runs.
 */
const HAND_TICKED_FPS = 0.001;
const FRAME_MS = 1000 / 60;

/** Runs `n` ticker frames by hand, a 60 Hz frame apart. */
function frames(n: number) {
  for (let i = 0; i < n; i++) {
    now += FRAME_MS;
    gsap.ticker.tick();
  }
}

/** Runs the frame callbacks the clock queued to wake itself. */
function flushWake() {
  for (const callback of queued.splice(0)) callback(performance.now());
}

/**
 * Runs any queued wake, lets the clock go idle and the ticker sleep, then
 * drops GSAP's own queued frame: from here `queued` holds only frames a
 * wake asks for.
 */
function idle() {
  flushWake();
  frames(2);
  gsap.ticker.sleep();
  queued.length = 0;
  render.mockClear();
}

/** The stage scrolls on (true) or off (false) screen. */
function onScreen(isIntersecting: boolean) {
  FakeIO.last?.callback([{ isIntersecting }]);
}

/** A pointer move over `target`, bubbling up through the window. */
function move(target: HTMLElement) {
  target.dispatchEvent(new Event("pointermove", { bubbles: true }));
}

beforeEach(() => {
  now = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  gsap.ticker.fps(HAND_TICKED_FPS);
  render.mockClear();
  on.clear();
  input.movedAt = -1e9;
  sceneStore.setState({ live: false, visible: true, paused: 0, tier: 2 });
  const add = gsap.ticker.add.bind(gsap.ticker);
  const remove = gsap.ticker.remove.bind(gsap.ticker);
  vi.spyOn(gsap.ticker, "add").mockImplementation((callback, ...rest) => {
    const added = add(callback, ...rest);
    on.add(callback);
    return added;
  });
  vi.spyOn(gsap.ticker, "remove").mockImplementation((callback) => {
    remove(callback);
    on.delete(callback);
  });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    queued.push(callback);
    return queued.length;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("IntersectionObserver", FakeIO);
  vi.stubGlobal("ResizeObserver", FakeRO);
  stop = startClock(render, { sleep: true });
  gsap.ticker.sleep();

  host = document.createElement("div");
  elsewhere = document.createElement("p");
  document.body.append(host, elsewhere);
  // The stage's own input, bound as `bindDragInput` binds it: the slot
  // hears its moves after the window's capture listeners have run.
  detach = attachScene(host, document.createElement("canvas"), {
    setSize: () => {},
    bindInput: (el) => {
      const heard = () => {
        input.movedAt = performance.now();
      };
      el.addEventListener("pointermove", heard);
      return () => el.removeEventListener("pointermove", heard);
    },
    onReady: () => {},
  });
});

afterEach(() => {
  detach();
  stop();
  document.body.replaceChildren();
  FakeIO.last = null;
  queued.length = 0;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  gsap.ticker.fps(GSAP_FPS);
});

describe("pointer moves and the sleeping scene clock", () => {
  it("schedule no frame while the stage is off screen", () => {
    onScreen(false);
    idle();
    for (let i = 0; i < 20; i++) {
      move(host);
      move(elsewhere);
    }
    expect(queued).toHaveLength(0);
    frames(5);
    expect(on.size).toBe(0);
    expect(render).not.toHaveBeenCalled();
  });

  it("schedule no frame when the stage on screen does not hear them", () => {
    onScreen(true);
    idle();
    for (let i = 0; i < 20; i++) move(elsewhere);
    expect(queued).toHaveLength(0);
    expect(on.size).toBe(0);
    expect(render).not.toHaveBeenCalled();
  });

  it("wake the clock on the first move the stage on screen hears", () => {
    onScreen(true);
    idle();
    move(host);
    // Queued inside the move's own dispatch: drawn in that frame.
    expect(queued).toHaveLength(1);
    flushWake();
    expect(on.size).toBe(1);
    frames(1);
    expect(render).toHaveBeenCalledTimes(1);
    // Further moves, heard or not, keep it drawing for the pointer grace.
    move(host);
    move(elsewhere);
    frames(1);
    expect(on.size).toBe(1);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it("let the stage draw as soon as it comes back into view", () => {
    onScreen(false);
    idle();
    for (let i = 0; i < 5; i++) move(host);
    expect(queued).toHaveLength(0);
    onScreen(true);
    expect(queued).toHaveLength(1);
    flushWake();
    frames(1);
    expect(render).toHaveBeenCalledTimes(1);
  });
});

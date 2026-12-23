// @vitest-environment jsdom
import { gsap } from "gsap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { kick, startClock, tween } from "../clock";
import { input, pauseScene, sceneStore } from "../store";

const render = vi.fn();
let stop = () => {};

/** Runs `n` ticker frames by hand. */
function frames(n: number) {
  for (let i = 0; i < n; i++) gsap.ticker.tick();
}

beforeEach(() => {
  render.mockClear();
  input.movedAt = -1e9;
  sceneStore.setState({ live: true, visible: true, paused: 0, tier: 2 });
  stop = startClock(render);
  // Drive the ticker manually: no rAF loop in the test.
  gsap.ticker.sleep();
  // Settle the first tick's scroll reading.
  frames(1);
  render.mockClear();
});

afterEach(() => {
  stop();
  scrollTo(0, 0);
});

describe("the scene clock", () => {
  it("renders zero frames while idle", () => {
    frames(120);
    expect(render).not.toHaveBeenCalled();
  });

  it("renders exactly the kicked frames, then sleeps", () => {
    kick(3);
    frames(20);
    expect(render).toHaveBeenCalledTimes(3);
  });

  it("redraws on scroll only while a view is visible", () => {
    Object.defineProperty(window, "scrollY", { value: 40, configurable: true });
    frames(1);
    expect(render).toHaveBeenCalledTimes(1);

    sceneStore.setState({ visible: false });
    Object.defineProperty(window, "scrollY", { value: 80, configurable: true });
    frames(5);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("renders nothing while paused, and resumes on release", () => {
    const release = pauseScene();
    const second = pauseScene();
    kick(5);
    frames(10);
    expect(render).not.toHaveBeenCalled();

    release();
    release();
    frames(2);
    expect(render).not.toHaveBeenCalled();
    expect(sceneStore.getState().paused).toBe(1);

    // The frames asked for while paused are drawn once it resumes.
    second();
    frames(10);
    expect(render).toHaveBeenCalledTimes(5);
  });

  it("runs the caller's onComplete and still lets the clock sleep", () => {
    const done = vi.fn();
    const target = { t: 0 };
    tween(target, { t: 1, duration: 0, onComplete: done });
    frames(5);
    expect(done).toHaveBeenCalledTimes(1);
    expect(target.t).toBe(1);
    render.mockClear();
    frames(120);
    expect(render).not.toHaveBeenCalled();
  });

  it("sleeps again after a newer tween overwrites a running one", () => {
    const interrupted = vi.fn();
    const target = { t: 0 };
    tween(target, { t: 1, duration: 5, onInterrupt: interrupted });
    frames(2);
    tween(target, { t: 0, duration: 0 });
    frames(2);
    render.mockClear();
    frames(120);
    expect(render).not.toHaveBeenCalled();
  });
});

describe("the scene clock in sleep mode", () => {
  const queued: FrameRequestCallback[] = [];
  /** Runs the frame callbacks the clock queued to wake itself. */
  const flushWake = () => {
    for (const callback of queued.splice(0)) callback(performance.now());
  };
  // Callbacks added to the ticker since the spies went on: the clock's tick.
  const on = new Set<gsap.TickerCallback>();
  const onTicker = () => on.size;
  /**
   * Runs any queued wake, lets the clock go idle and the ticker sleep, then
   * drops GSAP's own queued frame: from here `queued` holds only frames a
   * wake asks for.
   */
  const idle = () => {
    flushWake();
    frames(2);
    gsap.ticker.sleep();
    queued.length = 0;
    render.mockClear();
  };

  beforeEach(() => {
    stop();
    on.clear();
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
    stop = startClock(render, { sleep: true });
    gsap.ticker.sleep();
    frames(1);
    render.mockClear();
  });

  afterEach(() => {
    stop();
    queued.length = 0;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("leaves the ticker once idle, and comes back on a kick", () => {
    expect(onTicker()).toBe(0);
    kick(2);
    expect(onTicker()).toBe(0);
    flushWake();
    expect(onTicker()).toBe(1);
    frames(10);
    expect(render).toHaveBeenCalledTimes(2);
    expect(onTicker()).toBe(0);
  });

  it("wakes on scroll and on pointer input", () => {
    Object.defineProperty(window, "scrollY", { value: 40, configurable: true });
    window.dispatchEvent(new Event("scroll"));
    flushWake();
    frames(3);
    expect(render).toHaveBeenCalledTimes(1);
    expect(onTicker()).toBe(0);

    input.movedAt = performance.now();
    window.dispatchEvent(new Event("pointermove"));
    flushWake();
    frames(2);
    expect(render).toHaveBeenCalledTimes(3);
  });

  it("wakes on a store change, and stays off while paused", () => {
    const release = pauseScene();
    flushWake();
    kick(3);
    flushWake();
    frames(5);
    expect(render).not.toHaveBeenCalled();
    expect(onTicker()).toBe(0);
    release();
    flushWake();
    frames(5);
    expect(render).toHaveBeenCalledTimes(3);
  });

  it("lets GSAP's ticker sleep on its first idle frame, until stopped", () => {
    expect(gsap.config().autoSleep).toBe(1);
    stop();
    expect(gsap.config().autoSleep).toBe(120);
  });

  it("schedules no frame on a wake with no live session", () => {
    sceneStore.setState({ live: false });
    idle();
    kick(3);
    input.movedAt = performance.now();
    window.dispatchEvent(new Event("pointermove"));
    window.dispatchEvent(new Event("scroll"));
    expect(queued).toHaveLength(0);
    expect(onTicker()).toBe(0);
    expect(render).not.toHaveBeenCalled();
  });

  it("schedules a frame on a wake with a live session", () => {
    idle();
    expect(onTicker()).toBe(0);
    input.movedAt = performance.now();
    window.dispatchEvent(new Event("pointermove"));
    expect(queued).toHaveLength(1);
    flushWake();
    expect(onTicker()).toBe(1);
    frames(1);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("is a no-op once stepped down to the poster", () => {
    // SceneMonitor's last step: tier 0, then the loader detaches the stage.
    sceneStore.setState({ tier: 0, maxTier: 0 });
    idle();
    expect(onTicker()).toBe(0);
    kick(2);
    input.movedAt = performance.now();
    window.dispatchEvent(new Event("pointermove"));
    expect(queued).toHaveLength(0);

    sceneStore.setState({ live: false });
    window.dispatchEvent(new Event("pointermove"));
    window.dispatchEvent(new Event("wheel"));
    expect(queued).toHaveLength(0);
    expect(onTicker()).toBe(0);
    expect(render).not.toHaveBeenCalled();
  });

  it("keeps frames asked for while not live, and draws them once live", () => {
    sceneStore.setState({ live: false });
    idle();
    kick(2);
    expect(queued).toHaveLength(0);
    sceneStore.setState({ live: true });
    expect(queued).toHaveLength(1);
    flushWake();
    frames(5);
    expect(render).toHaveBeenCalledTimes(2);
  });

  it("stops listening when stopped", () => {
    stop();
    queued.length = 0;
    kick();
    window.dispatchEvent(new Event("scroll"));
    expect(queued).toHaveLength(0);
    expect(onTicker()).toBe(0);
  });
});

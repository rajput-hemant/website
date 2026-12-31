// @vitest-environment jsdom
import { subscribeObserver } from "@/flavors/nephele/lib/atlas/observer";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const hidden = (value: boolean) => {
  Object.defineProperty(document, "hidden", {
    configurable: true,
    get: () => value,
  });
  document.dispatchEvent(new Event("visibilitychange"));
};

describe("the observer's clock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T10:00:30"));
  });
  afterEach(() => {
    hidden(false);
    vi.useRealTimers();
  });

  test("wakes on the minute, never while the tab is hidden", () => {
    const listener = vi.fn();
    const off = subscribeObserver(listener);
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(29_000);
    expect(listener).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(listener).toHaveBeenCalledTimes(1);

    hidden(true);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(300_000);
    expect(listener).toHaveBeenCalledTimes(1);
    hidden(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(1);

    off();
    expect(vi.getTimerCount()).toBe(0);
  });
});

import {
  currentDrag,
  currentStop,
  landing,
  onDrag,
  onStop,
  parseStop,
  setDrag,
  setStop,
} from "@/flavors/enfilade/lib/scene/walk";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  setStop("entrance");
  setDrag(null);
});

describe("enfilade walk", () => {
  it("starts at the entrance", () => {
    expect(currentStop()).toBe("entrance");
  });

  it("tells listeners where the visitor stands, once per move", () => {
    const listener = vi.fn();
    const off = onStop(listener);
    setStop(2);
    setStop(2);
    setStop("exit");
    expect(listener.mock.calls).toEqual([[2], ["exit"]]);
    expect(currentStop()).toBe("exit");
    off();
    setStop(3);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("reads stations back from the page", () => {
    expect(parseStop("entrance")).toBe("entrance");
    expect(parseStop("exit")).toBe("exit");
    expect(parseStop("4")).toBe(4);
    expect(parseStop("0")).toBeNull();
    expect(parseStop("1.5")).toBeNull();
    expect(parseStop("lobby")).toBeNull();
    expect(parseStop(undefined)).toBeNull();
  });

  it("tells the rooms where a drag stands, and when it lets go", () => {
    const listener = vi.fn();
    const off = onDrag(listener);
    setDrag(1.4);
    setDrag(1.4);
    setDrag(null);
    expect(listener.mock.calls).toEqual([[1.4], [null]]);
    expect(currentDrag()).toBeNull();
    off();
  });

  it("settles a drag on the nearest stop, a throw carrying it on", () => {
    // Let go standing still: the nearest stop.
    expect(landing(1.4, 0, 11)).toBe(1);
    expect(landing(1.6, 0, 11)).toBe(2);
    // A flick forward carries past the nearest, but at most two stops.
    expect(landing(1.4, 2, 11)).toBe(2);
    expect(landing(1.2, 40, 11)).toBe(3);
    expect(landing(3, -4, 11)).toBe(2);
    // Never off either end of the walk.
    expect(landing(0.2, -30, 11)).toBe(0);
    expect(landing(9.8, 30, 11)).toBe(10);
    expect(landing(2, 0, 0)).toBe(0);
  });
});

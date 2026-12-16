import {
  currentStop,
  onStop,
  parseStop,
  setStop,
} from "@/flavors/enfilade/lib/scene/walk";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => setStop("entrance"));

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
});

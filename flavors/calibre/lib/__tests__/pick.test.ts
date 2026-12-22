// @vitest-environment jsdom
import {
  nearestJewel,
  onPickJewel,
  pickJewel,
} from "@/flavors/calibre/lib/scene/pick";
import { describe, expect, it, vi } from "vitest";

describe("picking a jewel", () => {
  const centres = new Map([
    [1, { x: 100, y: 100 }],
    [2, { x: 140, y: 100 }],
  ]);

  it("finds the nearest jewel within reach", () => {
    expect(nearestJewel(centres, 104, 98, 24)).toBe(1);
    expect(nearestJewel(centres, 130, 100, 24)).toBe(2);
  });

  it("finds none beyond reach", () => {
    expect(nearestJewel(centres, 300, 300, 24)).toBe(0);
  });

  it("carries the jewel to a listener, and stops when unbound", () => {
    const heard = vi.fn();
    const off = onPickJewel(heard);
    pickJewel(3);
    off();
    pickJewel(4);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith(3);
  });
});

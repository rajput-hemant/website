import {
  bandOfCloud,
  climb,
  endClimb,
  onClimb,
  setClimb,
  startClimb,
} from "@/flavors/nephele/lib/atlas/climb";
import { expect, test, vi } from "vitest";

test("maps clouds to the bands they are met in while a climb is on", () => {
  const heard = vi.fn();
  const off = onClimb(heard);
  expect(bandOfCloud(2)).toBe(-1);
  startClimb([2, 0, 1], -0.5);
  expect(bandOfCloud(2)).toBe(0);
  expect(bandOfCloud(0)).toBe(1);
  expect(bandOfCloud(1)).toBe(2);
  expect(bandOfCloud(5)).toBe(-1);
  setClimb(1.2, 2.5);
  setClimb(1.2, 2.5);
  expect(climb.pos).toBe(1.2);
  expect(climb.alt).toBe(2.5);
  endClimb();
  expect(bandOfCloud(2)).toBe(-1);
  setClimb(3, 4);
  expect(climb.pos).toBe(0);
  expect(climb.alt).toBe(0);
  expect(heard).toHaveBeenCalledTimes(3);
  off();
  startClimb([0], 0);
  expect(heard).toHaveBeenCalledTimes(3);
  endClimb();
});

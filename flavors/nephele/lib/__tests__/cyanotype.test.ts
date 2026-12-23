import {
  exposed,
  FULL_MINUTES,
  HOLD_MS,
  minutesOf,
  noteOf,
  stepped,
} from "@/flavors/nephele/lib/cyanotype";
import { expect, test } from "vitest";

test("exposes with the time held, up to a full dose", () => {
  expect(exposed(0, 0)).toBe(0);
  expect(exposed(0, HOLD_MS / 2)).toBeCloseTo(0.5);
  expect(exposed(0.8, HOLD_MS)).toBe(1);
  expect(exposed(0.3, -50)).toBe(0.3);
});

test("steps a quarter at a time", () => {
  expect(stepped(0)).toBe(0.25);
  expect(stepped(0.25)).toBe(0.5);
  expect(stepped(0.3)).toBe(0.5);
  expect(stepped(0.9)).toBe(1);
  expect(stepped(1)).toBe(1);
});

test("reads the dose as minutes and notes it", () => {
  expect(minutesOf(0)).toBe(0);
  expect(minutesOf(1)).toBe(FULL_MINUTES);
  expect(minutesOf(2)).toBe(FULL_MINUTES);
  expect(noteOf(0)).toBe("Unexposed");
  expect(noteOf(1 / FULL_MINUTES)).toBe("1 minute in the sun");
  expect(noteOf(0.5)).toBe("6 minutes in the sun");
  expect(noteOf(1)).toBe("Fixed and washed, 12 minutes");
});

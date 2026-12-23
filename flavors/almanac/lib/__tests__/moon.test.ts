import { describe, expect, test } from "vitest";

import { illumination, moonPath, moonPhase, phaseName, SYNODIC } from "../moon";

const DAY = 86_400_000;

describe("the moon's phase", () => {
  test("a known new moon and full moon read as such", () => {
    // New moon 6 January 2000; full moon 21 January 2000 (04:40 UT).
    expect(phaseName(moonPhase(new Date(Date.UTC(2000, 0, 6, 18))))).toBe(
      "New moon"
    );
    expect(phaseName(moonPhase(new Date(Date.UTC(2000, 0, 21, 5))))).toBe(
      "Full moon"
    );
    // Full moon 24 June 2021, about 21 years on.
    expect(phaseName(moonPhase(new Date(Date.UTC(2021, 5, 24, 18))))).toBe(
      "Full moon"
    );
  });

  test("the phase stays in [0, 1) before the reference date too", () => {
    const p = moonPhase(new Date(Date.UTC(1990, 0, 1)));
    expect(p).toBeGreaterThanOrEqual(0);
    expect(p).toBeLessThan(1);
  });

  test("the phase repeats every synodic month", () => {
    const a = new Date(Date.UTC(2026, 2, 3));
    const b = new Date(a.getTime() + SYNODIC * DAY);
    expect(moonPhase(b)).toBeCloseTo(moonPhase(a), 6);
  });

  test("illumination runs from dark at new to whole at full", () => {
    expect(illumination(0)).toBeCloseTo(0);
    expect(illumination(0.25)).toBeCloseTo(0.5);
    expect(illumination(0.5)).toBeCloseTo(1);
  });

  test("the lit path is empty at new and a closed figure otherwise", () => {
    expect(moonPath(0, 10)).toBe("");
    for (const p of [0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9]) {
      const d = moonPath(p, 10);
      expect(d.startsWith("M10 0A")).toBe(true);
      expect(d.endsWith("Z")).toBe(true);
    }
  });

  test("waxing is lit on the right limb, waning on the left", () => {
    // The limb arc's sweep flag: 1 draws the right half from top to bottom.
    expect(moonPath(0.2, 10)).toMatch(/^M10 0A10 10 0 0 1 /);
    expect(moonPath(0.8, 10)).toMatch(/^M10 0A10 10 0 0 0 /);
  });
});

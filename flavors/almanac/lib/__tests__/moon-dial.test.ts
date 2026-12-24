import { describe, expect, test } from "vitest";

import { moonPhase, phaseName } from "../moon";
import {
  DAY,
  dialRange,
  discTurn,
  lettersOn,
  moonAge,
  nightDate,
  nightLabel,
  nightOf,
  principalPhases,
  relativeNight,
  stepLetter,
  stepPhase,
} from "../moon-dial";

const night = (y: number, m: number, d: number) =>
  nightOf(Date.UTC(y, m, d, 12));

describe("the moon dial", () => {
  test("nights are UTC days, read in the evening", () => {
    const n = night(2026, 11, 24);
    expect(nightDate(n).toISOString()).toBe("2026-12-24T18:00:00.000Z");
    expect(nightLabel(n)).toBe("Thu 24 Dec 2026");
  });

  test("the disc turns half a turn a lunation, without a jump at new", () => {
    const n = night(2026, 11, 1);
    const turns = Array.from({ length: 60 }, (_, i) => discTurn(n + i, n));
    for (let i = 1; i < turns.length; i++) {
      const step = (turns[i] ?? 0) - (turns[i - 1] ?? 0);
      expect(step).toBeCloseTo(180 / 29.530588853, 6);
    }
    // Full moon (21 January 2000) stands the moon at the top: a multiple of 180.
    const full = night(2000, 0, 21);
    const t = discTurn(full, full);
    const r = ((t % 180) + 180) % 180;
    expect(Math.min(r, 180 - r)).toBeLessThan(8);
  });

  test("the four principal phases come in order and read as such", () => {
    const phases = principalPhases(night(2026, 11, 24));
    expect(phases.map((p) => p.name)).toEqual([
      "New moon",
      "First quarter",
      "Full moon",
      "Last quarter",
    ]);
    for (let i = 1; i < 4; i++) {
      expect(
        (phases[i]?.night ?? 0) - (phases[i - 1]?.night ?? 0)
      ).toBeGreaterThanOrEqual(7);
    }
    const full = phases[2]?.night ?? 0;
    expect(phaseName(moonPhase(nightDate(full)))).toBe("Full moon");
    expect(moonAge(full)).toBeGreaterThan(13);
    expect(moonAge(full)).toBeLessThan(16.5);
  });

  test("a new moon's night opens its own lunation", () => {
    let n = night(2026, 0, 1);
    for (let i = 0; i < 24; i++) {
      const next = stepPhase(n, 1);
      n = next.night;
      expect(principalPhases(n).map((p) => p.night)).toContain(n);
      if (next.name === "New moon") {
        expect(principalPhases(n)[0]?.night).toBe(n);
      }
    }
  });

  test("a phase step never stays on the same night", () => {
    let n = night(2026, 0, 1);
    for (let i = 0; i < 12; i++) {
      const next = stepPhase(n, 1);
      expect(next.night).toBeGreaterThan(n);
      expect(next.night - n).toBeLessThanOrEqual(9);
      expect(stepPhase(next.night, -1).night).toBeLessThan(next.night);
      n = next.night;
    }
  });

  test("letters: the range reaches the earliest, stepping finds neighbours", () => {
    const tonight = night(2026, 11, 24);
    const letters = [
      { slug: "a", label: "Letter No. 001", night: tonight - 80 },
      { slug: "b", label: "Letter No. 002", night: tonight - 3 },
    ];
    expect(dialRange([], tonight)).toEqual({
      min: tonight - 30,
      max: tonight + 30,
    });
    expect(dialRange(letters, tonight).min).toBe(tonight - 80);
    expect(stepLetter(letters, tonight, -1)).toBe(tonight - 3);
    expect(stepLetter(letters, tonight - 3, -1)).toBe(tonight - 80);
    expect(stepLetter(letters, tonight, 1)).toBeNull();
    expect(lettersOn(letters, tonight - 3).map((l) => l.slug)).toEqual(["b"]);
  });

  test("nights read relative to tonight", () => {
    expect(relativeNight(10, 10)).toBe("tonight");
    expect(relativeNight(9, 10)).toBe("last night");
    expect(relativeNight(11, 10)).toBe("tomorrow night");
    expect(relativeNight(7, 10)).toBe("3 nights ago");
    expect(relativeNight(14, 10)).toBe("in 4 nights");
    expect(DAY).toBe(86_400_000);
  });
});

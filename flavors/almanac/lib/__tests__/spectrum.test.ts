import {
  bandAt,
  FRAUNHOFER,
  lineBreadth,
  linesFor,
  nearestLine,
  nmText,
  spectralHex,
} from "@/flavors/almanac/lib/spectrum";
import { describe, expect, it } from "vitest";

import { labExperiments } from "@/content/lab";

describe("the register through the spectroscope", () => {
  it("gives every mounting a Fraunhofer line, first named first", () => {
    const lines = linesFor(labExperiments);
    expect(lines.map((l) => [l.name, l.letter, l.nm])).toEqual([
      ["WebGL", "C", 656.3],
      ["GLSL", "F", 486.1],
      ["Typography", "D", 589.3],
    ]);
    expect(lines.every((l) => l.used.join() === "1")).toBe(true);
  });

  it("counts a mounting once per instrument, whatever its case", () => {
    const lines = linesFor([
      { slug: "a", title: "A", year: 2025, tags: ["WebGL", " webgl ", ""] },
      { slug: "b", title: "B", year: 2026, tags: ["Canvas", "WEBGL"] },
    ]);
    expect(lines.map((l) => [l.name, l.used])).toEqual([
      ["WebGL", [1, 2]],
      ["Canvas", [2]],
    ]);
    const [webgl, canvas] = lines;
    if (!webgl || !canvas) throw new Error("lines");
    expect(lineBreadth(webgl, 2)).toBeGreaterThan(lineBreadth(canvas, 2));
  });

  it("letters no more lines than Fraunhofer did here", () => {
    const tags = Array.from({ length: 12 }, (_, i) => `T${i}`);
    expect(linesFor([{ slug: "x", title: "X", year: 1, tags }])).toHaveLength(
      FRAUNHOFER.length
    );
    expect(linesFor([])).toEqual([]);
  });

  it("lays the band red to violet and finds the nearest line", () => {
    expect(bandAt(720)).toBe(0);
    expect(bandAt(380)).toBe(1);
    expect(bandAt(900)).toBe(0);
    const lines = linesFor(labExperiments);
    expect(nearestLine(lines, 0)).toBe(0);
    expect(nearestLine(lines, 1)).toBe(1);
    expect(nearestLine(lines, bandAt(590))).toBe(2);
    expect(nearestLine([], 0.5)).toBe(-1);
  });

  it("colours the light as the eye sees it", () => {
    expect(spectralHex(656)).toMatch(/^#ff0000$|^#ff/);
    expect(spectralHex(530)).toMatch(/^#[0-9a-f]{2}ff/);
    expect(spectralHex(450)).toMatch(/ff$/);
    expect(spectralHex(200)).toBe("#000000");
    expect(nmText(486.1)).toBe("486.1 nm");
  });
});

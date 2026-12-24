import { describe, expect, it } from "vitest";

import {
  DISC,
  groovesOf,
  mouthAt,
  mouthKey,
  repertoireBands,
  SLIDE,
} from "../inner-sleeve";

const groups = [
  { title: "Languages", items: ["TypeScript", "Rust", "Go"] },
  { title: "Frontend", items: ["React", "Next.js", "Vue", "Svelte", "CSS"] },
  { title: "Empty", items: [] },
  { title: "Tools", items: ["Git"] },
];

describe("repertoireBands", () => {
  const bands = repertoireBands(groups);

  it("presses one band per group with skills, outermost first", () => {
    expect(bands.map((b) => b.title)).toEqual([
      "Languages",
      "Frontend",
      "Tools",
    ]);
    expect(bands[0]?.outer).toBe(DISC.outer);
    expect(bands.at(-1)?.inner).toBeCloseTo(DISC.inner, 0);
  });

  it("makes a longer group a wider band, and none a sliver", () => {
    const width = (i: number) =>
      (bands[i]?.outer ?? 0) - (bands[i]?.inner ?? 0);
    expect(width(1)).toBeGreaterThan(width(0));
    expect(width(2)).toBeGreaterThan(20);
  });

  it("is empty with no skills", () => {
    expect(repertoireBands([])).toEqual([]);
    expect(repertoireBands([{ title: "x", items: [] }])).toEqual([]);
  });

  it("lays grooves inside each band", () => {
    for (const band of bands) {
      for (const r of groovesOf(band)) {
        expect(r).toBeLessThanOrEqual(band.outer);
        expect(r).toBeGreaterThan(band.inner);
      }
    }
  });
});

describe("mouthAt", () => {
  const bands = repertoireBands(groups);
  // The out value that puts the disc's centre at distance d from the mouth.
  const outFor = (d: number, side: 1 | -1) =>
    (0.5 - (side * d * (SLIDE.size / 2)) / DISC.edge) /
    (SLIDE.travel * SLIDE.size);

  it("reads in, the bands inwards, the label, the bands outwards, out", () => {
    expect(mouthAt(0, bands)).toEqual({ kind: "in" });
    expect(mouthAt(1, bands)).toEqual({ kind: "out" });
    const mid = (i: number) =>
      ((bands[i]?.outer ?? 0) + (bands[i]?.inner ?? 0)) / 2;
    for (const i of [0, 1, 2]) {
      expect(mouthAt(outFor(mid(i), 1), bands)).toEqual({
        kind: "band",
        index: i,
      });
      expect(mouthAt(outFor(mid(i), -1), bands)).toEqual({
        kind: "band",
        index: i,
      });
    }
    expect(mouthAt(outFor(10, 1), bands)).toEqual({ kind: "label" });
  });

  it("names the nearer band in a land, and copes with odd input", () => {
    const land = ((bands[0]?.inner ?? 0) + (bands[1]?.outer ?? 0)) / 2;
    expect(mouthAt(outFor(land + 1, 1), bands)).toEqual({
      kind: "band",
      index: 0,
    });
    expect(mouthAt(Number.NaN, bands)).toEqual({ kind: "in" });
    expect(mouthAt(0.5, [])).toEqual({ kind: "label" });
    expect(mouthKey({ kind: "band", index: 2 })).toBe("band-2");
    expect(mouthKey({ kind: "out" })).toBe("out");
  });
});

import { describe, expect, it } from "vitest";

import {
  bandsCut,
  cutLine,
  HEAD_STEPS,
  headRadius,
  LATHE,
  latheLineKey,
  latheLines,
  latheTake,
  placeAt,
  takeName,
} from "../lathe";

const take = (tags: readonly string[], title = "Signature field") =>
  latheTake({ title, tags, year: 2026 }, 0);

describe("latheTake", () => {
  it("cuts one band per tag, in order, outer to inner", () => {
    const cut = take(["WebGL", "GLSL", "Typography"]);
    expect(cut.take).toBe("Take 01");
    expect(cut.bands.map((b) => b.name)).toEqual([
      "WebGL",
      "GLSL",
      "Typography",
    ]);
    for (const [i, band] of cut.bands.entries()) {
      expect(band.outer).toBeGreaterThan(band.inner);
      const next = cut.bands[i + 1];
      if (next) expect(band.inner - next.outer).toBeCloseTo(LATHE.land);
    }
    expect(cut.bands[0]?.outer).toBe(LATHE.outer);
    expect(cut.end).toBeGreaterThanOrEqual(LATHE.inner);
    expect(cut.end).toBeGreaterThan(LATHE.label);
  });

  it("lays grooves only inside the bands, never in a land", () => {
    const cut = take(["WebGL", "GLSL", "Typography"]);
    expect(cut.grooves.length).toBeGreaterThan(10);
    for (const r of cut.grooves) {
      expect(
        cut.bands.some((b) => r <= b.outer + 0.01 && r >= b.inner - 0.01)
      ).toBe(true);
    }
  });

  it("gives a longer name a wider band, and no band a sliver", () => {
    const cut = take(["Go", "Typography"]);
    const [a, b] = cut.bands.map((band) => band.outer - band.inner);
    expect(b ?? 0).toBeGreaterThan(a ?? 0);
    expect(a ?? 0).toBeGreaterThan(5);
  });

  it("cuts a take with no tags as one band, its title", () => {
    expect(take([]).bands.map((b) => b.name)).toEqual(["Signature field"]);
    expect(take([], "  ").bands.map((b) => b.name)).toEqual(["Untitled"]);
    expect(take(["", " "]).bands).toHaveLength(1);
  });

  it("is deterministic", () => {
    expect(take(["WebGL", "GLSL"])).toEqual(take(["WebGL", "GLSL"]));
  });
});

describe("takeName", () => {
  it("numbers takes from 01", () => {
    expect(takeName(0)).toBe("Take 01");
    expect(takeName(11)).toBe("Take 12");
  });
});

describe("the cutting head", () => {
  const cut = take(["WebGL", "GLSL", "Typography"]);

  it("runs from the edge to the end of the cut", () => {
    expect(HEAD_STEPS).toBe(100);
    expect(headRadius(cut, 0)).toBe(LATHE.outer);
    expect(headRadius(cut, 1)).toBeCloseTo(cut.end);
    expect(headRadius(cut, -1)).toBe(LATHE.outer);
    expect(headRadius(cut, 2)).toBeCloseTo(cut.end);
  });

  it("names the band or the land under it, in order", () => {
    expect(placeAt(cut, 0)).toEqual({ kind: "edge" });
    expect(placeAt(cut, 1)).toEqual({ kind: "end" });
    const seen: string[] = [];
    for (let s = 1; s < HEAD_STEPS; s++) {
      const place = placeAt(cut, s / HEAD_STEPS);
      const key =
        place.kind === "band"
          ? `band-${place.index}`
          : place.kind === "land"
            ? `land-${place.after}`
            : place.kind;
      if (seen.at(-1) !== key) seen.push(key);
    }
    expect(seen).toEqual(["band-0", "land-0", "band-1", "land-1", "band-2"]);
  });

  it("counts a band cut only once the cut has passed its inner edge", () => {
    expect(bandsCut(cut, 0)).toBe(0);
    expect(bandsCut(cut, 1)).toBe(3);
    const first = cut.bands[0];
    if (!first) throw new Error("no band");
    const past = (LATHE.outer - first.inner + 0.5) / (LATHE.outer - cut.end);
    const short = (LATHE.outer - first.inner - 0.5) / (LATHE.outer - cut.end);
    expect(bandsCut(cut, past)).toBe(1);
    expect(bandsCut(cut, short)).toBe(0);
  });
});

describe("the lathe's readout", () => {
  const cut = take(["WebGL", "GLSL"]);
  const keys = latheLines(cut).map((line) => line.key);

  it("has a line for every place the head can be", () => {
    expect(keys).toEqual([
      "blank",
      "cut-0",
      "over-0",
      "land-0",
      "cut-1",
      "over-1",
      "land-1",
      "part",
      "done",
    ]);
    expect(latheLines(cut).at(-1)?.text).toBe(
      cutLine("Take 01", "Signature field", ["WebGL", "GLSL"])
    );
    expect(latheLines(cut)[0]?.text).toContain("a blank lacquer, 2 bands");
  });

  it("says blank, cutting, lifted, part cut and done", () => {
    expect(latheLineKey(cut, 0, 0)).toBe("blank");
    expect(latheLineKey(cut, 0.05, 0.05)).toBe("cut-0");
    expect(latheLineKey(cut, 0.05, 0.6)).toBe("over-0");
    expect(latheLineKey(cut, 0, 0.6)).toBe("part");
    expect(latheLineKey(cut, 0, 1)).toBe("done");
    expect(latheLineKey(cut, 1, 1)).toBe("done");
    expect(latheLineKey(cut, 0.97, 0.97)).toBe("cut-1");
    for (let s = 0; s <= HEAD_STEPS; s++) {
      expect(keys).toContain(latheLineKey(cut, s / HEAD_STEPS, s / HEAD_STEPS));
    }
  });
});

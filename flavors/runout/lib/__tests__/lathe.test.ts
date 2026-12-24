import { describe, expect, it } from "vitest";

import { LATHE, latheTake, takeName } from "../lathe";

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

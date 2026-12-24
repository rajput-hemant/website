import {
  bladeU,
  growSpecimen,
  growthParams,
} from "@/flavors/herbarium/lib/specimen/grow";
import {
  drawPlate,
  frameOf,
  plateOfBoard,
  viewOffset,
} from "@/flavors/herbarium/lib/specimen/plate";
import { describe, expect, it } from "vitest";

const specimen = growSpecimen(
  growthParams(
    {
      slug: "jiosaavn-api",
      year: 2021,
      stack: ["Node", "Hono", "Zod"],
      status: "archived",
    },
    2026
  )
);

describe("the plate", () => {
  it("draws the same plant every time, in a viewBox that is the scene's frame", () => {
    const a = drawPlate(specimen);
    expect(drawPlate(specimen)).toEqual(a);
    const [, , w = 0, h = 0] = a.viewBox.split(" ").map(Number);
    const frame = frameOf(specimen);
    expect(w / h).toBeCloseTo(frame.width / frame.height, 2);
    expect(a.blades.length).toBe(specimen.blades.length);
    expect(a.season).toBeGreaterThan(0);
  });

  it("leaves the seed coat off and the veins out of thumbnails", () => {
    const full = drawPlate(specimen);
    const thumb = drawPlate(specimen, "thumb");
    expect(full.lines.some((l) => l.tone === "vein")).toBe(true);
    expect(thumb.lines.some((l) => l.tone === "vein")).toBe(false);
    expect(thumb.lines.map((l) => l.d).join("").length).toBeLessThan(
      full.lines.map((l) => l.d).join("").length
    );
  });

  it("keeps tertiary veins for the lens and a seamless filled stem on the full plate only", () => {
    const full = drawPlate(specimen);
    const thumb = drawPlate(specimen, "thumb");
    expect(full.lines.some((l) => l.tone === "fine" && l.d.length > 0)).toBe(
      true
    );
    expect(thumb.lines.some((l) => l.tone === "fine")).toBe(false);
    // One closed outline per stem piece, and the thumbnail strokes instead.
    const pieces = specimen.stems.filter((s) => s.order >= 0).length;
    expect(full.stemFill.match(/Z/g)?.length).toBe(pieces);
    expect(thumb.stemFill).toBe("");
    expect(thumb.stems.length).toBeGreaterThan(0);
  });

  it("joins stem pieces at one width: a piece's foot is the next one's head", () => {
    const full = drawPlate(specimen);
    // Each outline: the far end's cap first, then the near end's.
    const outlines = full.stemFill
      .split("Z")
      .filter(Boolean)
      .map((d) =>
        [...d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => ({
          x: Number(m[1]),
          y: Number(m[2]),
        }))
      );
    const width = (pts: { x: number; y: number }[], from: number) => {
      const a = pts[from];
      const b = pts[from + 4];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const stems = specimen.stems.filter((s) => s.order >= 0);
    let joints = 0;
    for (let i = 0; i + 1 < stems.length; i++) {
      const a = stems[i];
      const b = stems[i + 1];
      if (!a || !b || a.b !== b.a) continue;
      if (Math.abs(a.r1 - b.r0) > 1e-9) continue;
      const foot = width(outlines[i] ?? [], 0);
      const head = width(outlines[i + 1] ?? [], 5);
      expect(Math.abs(foot - head)).toBeLessThan(0.5);
      joints++;
    }
    expect(joints).toBeGreaterThan(0);
  });

  it("refuses a board that does not decode", () => {
    expect(plateOfBoard("nonsense")).toBeNull();
  });
});

describe("the view offset", () => {
  const frame = { cu: 0.1, cv: -0.05, width: 0.6, height: 1.2 };

  it("fits a tall plant by its height in a wide slot, centred like xMidYMid meet", () => {
    const o = viewOffset(frame, 1.5, 1000);
    expect(o.height).toBeCloseTo(1200);
    expect(o.width / o.height).toBeCloseTo(1.5);
    // The region's centre is the frame's centre, in a full view whose y runs down.
    expect(o.x + o.width / 2).toBeCloseTo((frame.cu + 1.5) * 1000);
    expect(o.y + o.height / 2).toBeCloseTo((1 - frame.cv) * 1000);
  });

  it("fits by width when the slot is narrower than the plant", () => {
    const o = viewOffset(frame, 0.3, 1000);
    expect(o.width).toBeCloseTo(600);
    expect(o.width / o.height).toBeCloseTo(0.3);
  });
});

describe("the plate under the hand lens", () => {
  const seedling = growSpecimen(
    growthParams(
      { slug: "lipi", year: 2025, stack: ["Next.js"], status: "wip" },
      2026
    )
  );
  const fineOf = (s: typeof seedling) =>
    drawPlate(s).lines.find((l) => l.tone === "fine")?.d ?? "";
  const strokes = (d: string) => d.split("M").length - 1;

  it("steps along a blade closer together at its base and tip", () => {
    expect(bladeU(0, 18)).toBe(0);
    expect(bladeU(18, 18)).toBeCloseTo(1, 10);
    const first = bladeU(1, 18) - bladeU(0, 18);
    const middle = bladeU(10, 18) - bladeU(9, 18);
    expect(first).toBeLessThan(middle / 10);
    for (let i = 1; i <= 18; i++)
      expect(bladeU(i, 18)).toBeGreaterThan(bladeU(i - 1, 18));
  });

  it("gives a seedling's few leaves as much fine detail, each, as a grown plant's", () => {
    const perBlade = (s: typeof seedling) =>
      strokes(fineOf(s)) / s.blades.filter((b) => b.shape !== "petal").length;
    expect(seedling.blades.length).toBeLessThan(specimen.blades.length);
    expect(perBlade(seedling)).toBeGreaterThanOrEqual(perBlade(specimen));
  });
});

describe("the plate's blades and the collector's mark", () => {
  it("names every blade's place in the specimen and the middle of its midrib", () => {
    const full = drawPlate(specimen);
    const leaves = full.blades.map((b) => b.leaf).sort((a, b) => a - b);
    expect(leaves).toEqual(specimen.blades.map((_, i) => i));
    for (const blade of full.blades) {
      const [x, y] = (blade.mid ?? "").split(" ").map(Number);
      expect(Number.isFinite(x)).toBe(true);
      expect(Number.isFinite(y)).toBe(true);
    }
    // Thumbnails stay light: no midrib points.
    expect(drawPlate(specimen, "thumb").blades.every((b) => !b.mid)).toBe(true);
  });
});

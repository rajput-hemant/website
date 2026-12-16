import {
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

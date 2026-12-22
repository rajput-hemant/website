import {
  nearestEvent,
  plateAt,
  plateFigures,
  type TableBox,
} from "@/flavors/fiducial/components/table/table-math";
import { describe, expect, it } from "vitest";

const box: TableBox = { vw: 800, vh: 400, l: 0, t: 0, w: 800, h: 400 };

describe("the scanning table's geometry", () => {
  it("reads the plate's middle at rest", () => {
    expect(plateAt(box, { x: 0, y: 0, scale: 1 }, 400, 200)).toEqual([
      0.5, 0.5,
    ]);
    expect(plateFigures(box, { x: 0, y: 0, scale: 1 }, 1000, 500)).toEqual({
      u: 0.5,
      v: 0.5,
      coords: "0500.0 Y 0250.0",
    });
  });

  it("follows the pan and the zoom", () => {
    // Zoomed twice, the plate's top left quarter fills the view.
    const [u, v] = plateAt(box, { x: 0, y: 0, scale: 2 }, 400, 200);
    expect(u).toBeCloseTo(0.25);
    expect(v).toBeCloseTo(0.25);
    const [u2] = plateAt(box, { x: -800, y: 0, scale: 2 }, 400, 200);
    expect(u2).toBeCloseTo(0.75);
  });

  it("allows for a plate laid out off the viewport's origin", () => {
    const narrow: TableBox = {
      vw: 400,
      vh: 500,
      l: -300,
      t: 0,
      w: 1000,
      h: 500,
    };
    const [u] = plateAt(narrow, { x: 0, y: 0, scale: 1 }, 200, 250);
    expect(u).toBeCloseTo(0.5);
  });

  it("names the vertex under the reticle, and none out of reach", () => {
    const events = [
      { index: 0, vu: 0.2, vv: 0.5 },
      { index: 1, vu: 0.51, vv: 0.52 },
    ];
    expect(nearestEvent(events, box, { x: 0, y: 0, scale: 1 }, 40)).toBe(1);
    expect(nearestEvent(events, box, { x: 400, y: 0, scale: 1 }, 40)).toBe(-1);
    // Panned so the first vertex sits in the middle.
    expect(nearestEvent(events, box, { x: 240, y: 0, scale: 1 }, 40)).toBe(0);
    expect(nearestEvent([], box, { x: 0, y: 0, scale: 1 }, 40)).toBe(-1);
  });

  it("clamps the digitiser's figures", () => {
    const far = plateFigures(box, { x: 5000, y: 5000, scale: 1 }, 1000, 500);
    expect(far.coords).toBe("0000.0 Y 0000.0");
  });
});

import { stackLabels, terseLabels } from "@/flavors/maquette/lib/scene/labels";
import { describe, expect, it } from "vitest";

describe("stackLabels", () => {
  it("leaves labels that do not touch where they are", () => {
    expect(
      stackLabels([
        { x: 0, y: 0, w: 50, h: 20 },
        { x: 100, y: 0, w: 50, h: 20 },
      ])
    ).toEqual([0, 0]);
  });

  it("lifts the higher of two overlapping labels above the lower", () => {
    expect(
      stackLabels([
        { x: 0, y: 100, w: 80, h: 20 },
        { x: 40, y: 90, w: 80, h: 20 },
      ])
    ).toEqual([0, 12]);
  });

  it("keeps climbing past every label it would cover", () => {
    // The one at 95 climbs to 78, so the one at 78 climbs on to 56.
    expect(
      stackLabels([
        { x: 0, y: 100, w: 80, h: 20 },
        { x: 0, y: 78, w: 80, h: 20 },
        { x: 0, y: 95, w: 80, h: 20 },
      ])
    ).toEqual([0, 22, 17]);
  });

  it("never climbs above the floor", () => {
    // Unbounded, the upper label would climb to -2 (rise 12); the floor stops it at 0.
    expect(
      stackLabels(
        [
          { x: 0, y: 20, w: 80, h: 20 },
          { x: 40, y: 10, w: 80, h: 20 },
        ],
        2,
        0
      )
    ).toEqual([0, 10]);
  });
});

describe("terseLabels", () => {
  it("keeps every name where the stack resolved the overlaps", () => {
    const boxes = [
      { x: 0, y: 100, w: 80, h: 20 },
      { x: 40, y: 90, w: 80, h: 20 },
    ];
    expect(terseLabels(boxes, stackLabels(boxes))).toEqual([false, false]);
  });

  it("drops the farther name where the floor stopped the climb", () => {
    const boxes = [
      { x: 0, y: 20, w: 80, h: 20 },
      { x: 40, y: 10, w: 80, h: 20 },
    ];
    expect(terseLabels(boxes, stackLabels(boxes, 2, 0))).toEqual([false, true]);
  });

  it("drops a shown name that a terse pin's disc lands on", () => {
    // The floor holds the far label (1) where it is, so it goes terse, but
    // its disc at x 100 to 124 still sits on the near label's words.
    const boxes = [
      { x: 60, y: 20, w: 100, h: 20 },
      { x: 100, y: 12, w: 100, h: 20 },
    ];
    expect(terseLabels(boxes, stackLabels(boxes, 2, 12))).toEqual([true, true]);
  });

  it("places a flipped terse disc at the box's right end", () => {
    // Flipped, the far pin's disc is at x 176 to 200: clear of the near name.
    const boxes = [
      { x: 60, y: 20, w: 100, h: 20 },
      { x: 100, y: 12, w: 100, h: 20 },
    ];
    expect(
      terseLabels(boxes, stackLabels(boxes, 2, 12), 2, [false, true])
    ).toEqual([false, true]);
  });
});

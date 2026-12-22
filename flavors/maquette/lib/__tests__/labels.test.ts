import {
  placePins,
  spreadPins,
  stackLabels,
  stemStyle,
  terseLabels,
} from "@/flavors/maquette/lib/scene/labels";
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

describe("placePins", () => {
  it("flips a name that would run off the right edge and keeps a lifted piece's name", () => {
    const placed = placePins(
      [
        { x: 10, y: 100, w: 120, on: false },
        { x: 20, y: 100, w: 120, on: true },
        { x: 380, y: 50, w: 120, on: false },
      ],
      400
    );
    expect(placed[2]?.flip).toBe(true);
    expect(placed[0]?.flip).toBe(false);
    // The lifted one never goes terse, whatever it overlaps.
    expect(placed[1]?.terse).toBe(false);
    // The two at the same height overlapped: one climbed.
    expect((placed[0]?.rise ?? 0) + (placed[1]?.rise ?? 0)).toBeGreaterThan(0);
  });

  it("never climbs above the floor", () => {
    const placed = placePins(
      [
        { x: 10, y: 10, w: 200, on: false },
        { x: 10, y: 12, w: 200, on: false },
        { x: 10, y: 14, w: 200, on: false },
      ],
      800,
      0
    );
    for (const pin of placed)
      expect(pin.y - pin.rise).toBeGreaterThanOrEqual(0);
  });
});

describe("a climb that rounds to where it started", () => {
  // Two pins from the catalogue's dolly to its last piece at 900px: once
  // the second climbs above the first, rounding left it touching by a hair,
  // and the old climb set it to the same place for ever (the page hung).
  it("settles", () => {
    const boxes = [
      { x: 830.2131554583393, y: -126.84959585289592, w: 24, h: 24 },
      { x: 841.989162213818, y: -131.7286202081499, w: 24, h: 24 },
    ];
    const rise = stackLabels(boxes, 2);
    expect(rise[0]).toBe(0);
    expect((boxes[1]?.y ?? 0) - (rise[1] ?? 0)).toBeCloseTo(-152.85, 2);
  });
});

describe("spreadPins and stemStyle", () => {
  it("leads a crowded head sideways before anything climbs, and leaves a clear one alone", () => {
    const leads = spreadPins(
      [
        { x: 100, y: 200 },
        { x: 104, y: 196 },
        { x: 400, y: 100 },
      ],
      800
    );
    expect(leads[0]).toBe(0);
    expect(Math.abs((leads[1] ?? 0) + 104 - 100)).toBeGreaterThanOrEqual(28);
    expect(leads[2]).toBe(0);
  });

  it("keeps a led head on the stage", () => {
    const leads = spreadPins(
      [
        { x: 0, y: 50 },
        { x: 2, y: 50 },
      ],
      300
    );
    expect((leads[1] ?? 0) + 2).toBeGreaterThanOrEqual(0);
  });

  it("slants a led stem back to its roof", () => {
    const straight = stemStyle(10, 20, 0, 0);
    expect(straight.height).toBe("14.0px");
    expect(straight.transform).toContain("rotate(0.0000rad)");
    const led = stemStyle(10, 20, 0, 14);
    expect(led.height).toBe(`${Math.hypot(14, 14).toFixed(1)}px`);
    expect(led.transform).toContain(`rotate(${(Math.PI / 4).toFixed(4)}rad)`);
  });
});

describe("placePins", () => {
  it("never leaves a name over another pin's head", () => {
    const placed = placePins(
      [
        { x: 100, y: 100, w: 120, on: false },
        { x: 150, y: 100, w: 24, on: false },
      ],
      800
    );
    const named = placed[0];
    const other = placed[1];
    const overlaps =
      !named?.terse &&
      (other?.x ?? 0) < (named?.x ?? 0) + 120 &&
      (named?.y ?? 0) - (named?.rise ?? 0) <
        (other?.y ?? 0) - (other?.rise ?? 0) + 24 &&
      (other?.y ?? 0) - (other?.rise ?? 0) <
        (named?.y ?? 0) - (named?.rise ?? 0) + 24;
    expect(overlaps).toBe(false);
  });
});

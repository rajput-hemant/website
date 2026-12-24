import { describe, expect, test } from "vitest";

import { compassMarks, facingFor, facingName } from "../horizon";

describe("the horizon outside", () => {
  test("the reader faces south, turning east lowers the azimuth", () => {
    expect(facingFor(0)).toBe(180);
    expect(facingFor(45)).toBe(135);
    expect(facingFor(-90)).toBe(270);
    expect(facingFor(180)).toBe(0);
    expect(facingName(180)).toBe("south");
    expect(facingName(135)).toBe("south-east");
    expect(facingName(350)).toBe("north");
  });

  test("south stands mid-tape, east to its left as on the sky", () => {
    const marks = compassMarks(180, 60);
    const south = marks.find((m) => m.label === "S");
    expect(south?.x).toBeCloseTo(0.5, 6);
    const east = marks.find((m) => m.az === 165);
    const west = marks.find((m) => m.az === 195);
    expect(east?.x).toBeLessThan(0.5);
    expect(west?.x).toBeGreaterThan(0.5);
    expect(marks.every((m) => m.x >= 0 && m.x <= 1)).toBe(true);
    // Sorted left to right.
    expect(marks.map((m) => m.x)).toEqual(
      [...marks.map((m) => m.x)].sort((a, b) => a - b)
    );
  });

  test("a wider field shows more of the horizon, never behind the reader", () => {
    expect(compassMarks(180, 110).length).toBeGreaterThan(
      compassMarks(180, 40).length
    );
    expect(compassMarks(180, 110).every((m) => Math.abs(m.az - 180) < 90)).toBe(
      true
    );
    const across = compassMarks(5, 100);
    expect(across.some((m) => m.label === "N")).toBe(true);
  });
});

describe("the land outside", () => {
  test("the profile is the land's height by azimuth, turning with the reader", async () => {
    const { azimuthAt, landHeight, landmarksInView, skyline } =
      await import("../horizon");
    expect(azimuthAt(0.5, 180, 46)).toBeCloseTo(180, 6);
    expect(azimuthAt(0.2, 180, 46)).toBeLessThan(180);
    const p = skyline(180, 46, 2, 10);
    expect(p).toHaveLength(11);
    expect(p.every((q) => q.h >= 0.08 && q.h <= 0.85)).toBe(true);
    // The same azimuth reads the same height from any facing.
    expect(landHeight(200)).toBeCloseTo(landHeight(560), 9);
    // The observatory stands just right of south as the reader steps out.
    const dome = landmarksInView(180, 46, 2).find((m) => m.kind === "dome");
    expect(dome?.x).toBeGreaterThan(0.5);
    expect(dome?.x).toBeLessThan(1);
    // Facing north it is behind the reader.
    expect(landmarksInView(0, 46, 2).some((m) => m.kind === "dome")).toBe(
      false
    );
  });
});

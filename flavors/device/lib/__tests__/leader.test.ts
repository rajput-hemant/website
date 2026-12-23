import { describe, expect, it } from "vitest";

import { leaderPath, type LeaderInput } from "../leader";

const base: LeaderInput = {
  wide: true,
  side: "left",
  part: { x: 700, y: 400 },
  stage: { left: 500, top: 20, right: 1000, bottom: 880 },
  text: { left: 60, right: 300, y: 300 },
  label: { width: 120, height: 18 },
};

const points = (path: string) =>
  path.split(" ").map((p) => p.split(",").map(Number));

describe("leaderPath", () => {
  it("runs from the part to a shoulder level with the label, then to the text", () => {
    const path = leaderPath(base);
    expect(points(path.points)).toEqual([
      [700, 400],
      [640, 300],
      [310, 300],
    ]);
    expect(path.dot).toEqual({ x: 700, y: 400 });
    // The label sits on the shoulder, inside the stage.
    expect(path.label.x).toBe(510);
    expect(path.label.y).toBe(300 - 18 - 3);
  });

  it("mirrors for text on the right", () => {
    const path = leaderPath({
      ...base,
      side: "right",
      text: { left: 1060, right: 1300, y: 500 },
    });
    expect(points(path.points)).toEqual([
      [700, 400],
      [860, 500],
      [1050, 500],
    ]);
    expect(path.label.x + 120).toBe(990);
  });

  it("keeps a part turned out of frame, and the shoulder, on the stage", () => {
    const path = leaderPath({
      ...base,
      part: { x: 1200, y: -40 },
      text: { left: 60, right: 300, y: 1400 },
    });
    expect(path.dot).toEqual({ x: 992, y: 28 });
    const ys = points(path.points).map(([, y]) => y);
    expect(Math.max(...ys.map((y) => y ?? 0))).toBeLessThanOrEqual(872);
  });

  it("runs round the unit on a phone: out to the nearer margin, then down it", () => {
    const right = leaderPath({
      ...base,
      wide: false,
      part: { x: 980, y: 200 },
    });
    expect(points(right.points)).toEqual([
      [980, 200],
      [986, 200],
      [986, 879],
    ]);
    expect(right.label.x + 120).toBe(976);
    expect(right.label.y).toBe(879 - 18 - 8);

    const left = leaderPath({
      ...base,
      wide: false,
      part: { x: 620, y: 300 },
    });
    expect(points(left.points)).toEqual([
      [620, 300],
      [514, 300],
      [514, 879],
    ]);
    expect(left.label.x).toBe(524);
  });
});

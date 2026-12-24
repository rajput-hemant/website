import { describe, expect, it } from "vitest";

import {
  atByDrag,
  bucketByKey,
  bucketNear,
  clampAt,
  labBuckets,
  sayBench,
  sayBucket,
} from "../buckets";

const tiles = [
  { slug: "a", title: "A", year: 2026, tags: ["WebGL", "GLSL", "Type"] },
  { slug: "b", title: "B", year: 2025, tags: ["webgl ", "Audio", "WebGL"] },
];

describe("labBuckets", () => {
  it("makes one bucket per tag in board order, case and spacing aside", () => {
    const buckets = labBuckets(tiles);
    expect(buckets.map((b) => b.tag)).toEqual([
      "WebGL",
      "GLSL",
      "Type",
      "Audio",
    ]);
    expect(buckets[0]?.tiles.map((t) => t.slug)).toEqual(["a", "b"]);
    expect(buckets[3]?.tiles.map((t) => t.slug)).toEqual(["b"]);
  });

  it("gives every bucket its own glaze", () => {
    const glazes = labBuckets(tiles).map((b) => b.glaze);
    expect(new Set(glazes).size).toBe(glazes.length);
  });

  it("has no buckets for a board with no tags", () => {
    expect(labBuckets([])).toEqual([]);
    expect(
      labBuckets([{ slug: "x", title: "X", year: 2026, tags: [" "] }])
    ).toEqual([]);
  });
});

describe("the tongs along the bench", () => {
  it("keeps a position on the bench", () => {
    expect(clampAt(-1, 3)).toBe(0);
    expect(clampAt(9, 3)).toBe(2);
    expect(clampAt(Number.NaN, 3)).toBe(0);
    expect(clampAt(1, 1)).toBe(0);
  });

  it("carries the tongs a bay for each bay's width dragged, and settles on the nearest", () => {
    expect(atByDrag(0, 100, 300, 3)).toBe(1);
    expect(atByDrag(1, -150, 300, 3)).toBe(0);
    expect(atByDrag(2, 500, 300, 3)).toBe(2);
    expect(atByDrag(1, 50, 0, 3)).toBe(1);
    expect(bucketNear(1.4, 3)).toBe(1);
    expect(bucketNear(1.6, 3)).toBe(2);
  });

  it("sends Home and End to the ends and leaves other keys to the radios", () => {
    expect(bucketByKey("Home", 4)).toBe(0);
    expect(bucketByKey("End", 4)).toBe(3);
    expect(bucketByKey("ArrowRight", 4)).toBeNull();
    expect(bucketByKey("End", 0)).toBeNull();
  });
});

describe("the readings", () => {
  it("counts the tiles that carry a tag, never more than the board holds", () => {
    const [webgl, , , audio] = labBuckets(tiles);
    if (!webgl || !audio) throw new Error("no buckets");
    expect(sayBucket(webgl, 2)).toBe("All 2 tiles on the board carry it.");
    expect(sayBucket(audio, 2)).toBe(
      "1 of the 2 tiles on the board carries it."
    );
    const [one] = labBuckets(tiles.slice(0, 1));
    if (!one) throw new Error("no bucket");
    expect(sayBucket(one, 1)).toBe("The one tile on the board carries it.");
  });

  it("describes the bench as it stands, empty included", () => {
    expect(sayBench(labBuckets(tiles), 2)).toBe(
      "4 buckets of glaze, one for each tag on the board's 2 tiles."
    );
    expect(sayBench([], 0)).toMatch(/No tiles on the board/);
  });
});

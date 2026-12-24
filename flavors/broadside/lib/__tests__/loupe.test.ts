import {
  downTheSheet,
  keepOnSheet,
  LOUPE_PAGE,
  LOUPE_STEP,
  partAt,
  sayGlass,
  spotByKey,
} from "@/flavors/broadside/lib/loupe";
import { describe, expect, it } from "vitest";

describe("keepOnSheet", () => {
  it("keeps the whole glass on the paper", () => {
    expect(keepOnSheet({ x: 0, y: 0 }, 400, 1000, 50)).toEqual({
      x: 50,
      y: 50,
    });
    expect(keepOnSheet({ x: 999, y: 2000 }, 400, 1000, 50)).toEqual({
      x: 350,
      y: 950,
    });
    expect(keepOnSheet({ x: 120, y: 300 }, 400, 1000, 50)).toEqual({
      x: 120,
      y: 300,
    });
  });

  it("centres a glass wider than the sheet, and a spot that is no number", () => {
    expect(keepOnSheet({ x: 10, y: 10 }, 80, 1000, 50).x).toBe(40);
    expect(keepOnSheet({ x: Number.NaN, y: 10 }, 400, 1000, 50).x).toBe(200);
  });
});

describe("spotByKey", () => {
  const at = { x: 200, y: 500 };
  it("moves a step each way on the arrows", () => {
    expect(spotByKey(at, "ArrowRight", 400, 1000)).toEqual({
      x: 200 + LOUPE_STEP * 400,
      y: 500,
    });
    expect(spotByKey(at, "ArrowUp", 400, 1000)).toEqual({
      x: 200,
      y: 500 - LOUPE_STEP * 1000,
    });
  });

  it("moves a fifth on the Page keys and to the ends on Home and End", () => {
    expect(spotByKey(at, "PageDown", 400, 1000)?.y).toBe(
      500 + LOUPE_PAGE * 1000
    );
    expect(spotByKey(at, "Home", 400, 1000)?.y).toBe(0);
    expect(spotByKey(at, "End", 400, 1000)?.y).toBe(1000);
  });

  it("ignores any other key", () => {
    expect(spotByKey(at, "a", 400, 1000)).toBeNull();
  });
});

describe("reading the glass", () => {
  it("says how far down the sheet it is", () => {
    expect(downTheSheet(50, 1000, 50)).toBe(0);
    expect(downTheSheet(500, 1000, 50)).toBe(50);
    expect(downTheSheet(950, 1000, 50)).toBe(100);
    expect(downTheSheet(10, 60, 50)).toBe(0);
  });

  it("names the part whose band holds the glass", () => {
    const parts = [
      { name: "the name", top: 0 },
      { name: "Experience", top: 300 },
      { name: "Skills", top: 900 },
    ];
    expect(partAt(parts, 10)).toBe("the name");
    expect(partAt(parts, 300)).toBe("Experience");
    expect(partAt(parts, 2000)).toBe("Skills");
    expect(partAt([], 10)).toBe("");
  });

  it("says the part, the type's size and the place", () => {
    expect(sayGlass("Skills", 14.2, 40)).toBe(
      "Over Skills, 14px type, 40% down the sheet"
    );
    expect(sayGlass("Skills", 0, 40)).toBe("Over Skills, 40% down the sheet");
  });
});

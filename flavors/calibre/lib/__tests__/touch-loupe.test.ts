import { toPane } from "@/flavors/calibre/lib/scene/touch-loupe";
import { describe, expect, it } from "vitest";

describe("touch loupe", () => {
  const box = { left: 100, top: 50, width: 200, height: 100 };
  it("maps a point in the slot to -1..1 with y up", () => {
    expect(toPane(100, 50, box)).toEqual({ px: -1, py: 1 });
    expect(toPane(200, 100, box)).toEqual({ px: 0, py: -0 });
    expect(toPane(300, 150, box)).toEqual({ px: 1, py: -1 });
  });
  it("never divides by an empty box", () => {
    const at = toPane(0, 0, { left: 0, top: 0, width: 0, height: 0 });
    expect(Number.isFinite(at.px) && Number.isFinite(at.py)).toBe(true);
  });
});

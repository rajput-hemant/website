import { burnsOf } from "@/flavors/mission/lib/burns";
import { describe, expect, it } from "vitest";

describe("burnsOf", () => {
  it("counts the entries in each month, oldest first, and drops any before T-0", () => {
    expect(burnsOf([12, 3, 12, -2, 7, 3, 12])).toEqual([
      { t: 3, count: 2 },
      { t: 7, count: 1 },
      { t: 12, count: 3 },
    ]);
  });

  it("is empty for an empty log", () => {
    expect(burnsOf([])).toEqual([]);
  });
});

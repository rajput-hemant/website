import { describe, expect, it } from "vitest";

import { boxTabs } from "../pagination";

describe("boxTabs", () => {
  it("shows every box when there are few", () => {
    expect(boxTabs(1, 3)).toEqual([1, 2, 3]);
    expect(boxTabs(5, 9)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("keeps the ends and the neighbours when there are many", () => {
    expect(boxTabs(1, 20)).toEqual([1, 2, 3, 20]);
    expect(boxTabs(10, 20)).toEqual([1, 8, 9, 10, 11, 12, 20]);
    expect(boxTabs(20, 20)).toEqual([1, 18, 19, 20]);
  });
});

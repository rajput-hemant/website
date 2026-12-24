import { describe, expect, it } from "vitest";

import { scrubIntent, travelAt } from "../scrub";

describe("scrubIntent", () => {
  it("waits inside the slop", () => {
    expect(scrubIntent(0, 0)).toBe("wait");
    expect(scrubIntent(8, -8)).toBe("wait");
  });

  it("scrubs a move mostly sideways and scrolls one mostly upright", () => {
    expect(scrubIntent(12, 4)).toBe("scrub");
    expect(scrubIntent(-12, 4)).toBe("scrub");
    expect(scrubIntent(3, -20)).toBe("scroll");
    // A diagonal is the page's.
    expect(scrubIntent(10, 10)).toBe("scroll");
  });
});

describe("travelAt", () => {
  it("runs 0 to 1 between the thumb's half widths, clamped", () => {
    expect(travelAt(110, 100, 220, 10)).toBe(0);
    expect(travelAt(210, 100, 220, 10)).toBe(0.5);
    expect(travelAt(310, 100, 220, 10)).toBe(1);
    expect(travelAt(0, 100, 220, 10)).toBe(0);
    expect(travelAt(999, 100, 220, 10)).toBe(1);
  });

  it("is 0 for a box with no travel", () => {
    expect(travelAt(5, 0, 10, 10)).toBe(0);
  });
});

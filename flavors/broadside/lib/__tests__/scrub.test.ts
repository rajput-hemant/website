import { scrubIntent, shareAt } from "@/flavors/broadside/lib/scrub";
import { describe, expect, it } from "vitest";

describe("scrubIntent", () => {
  it("waits inside the slop", () => {
    expect(scrubIntent(5, 5)).toBe("wait");
    expect(scrubIntent(8, 0)).toBe("wait");
  });

  it("scrubs a sideways move past the slop", () => {
    expect(scrubIntent(12, 4)).toBe("scrub");
    expect(scrubIntent(-12, 4)).toBe("scrub");
  });

  it("lets an upright move scroll, a diagonal one too", () => {
    expect(scrubIntent(2, 20)).toBe("scroll");
    expect(scrubIntent(10, 10)).toBe("scroll");
  });
});

describe("shareAt", () => {
  it("reads across the box and clamps to its ends", () => {
    expect(shareAt(150, 100, 200)).toBe(0.25);
    expect(shareAt(0, 100, 200)).toBe(0);
    expect(shareAt(900, 100, 200)).toBe(1);
    expect(shareAt(150, 100, 0)).toBe(0);
  });
});

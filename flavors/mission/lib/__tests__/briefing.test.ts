import { briefingAt } from "@/flavors/mission/lib/briefing";
import { describe, expect, it } from "vitest";

describe("briefingAt", () => {
  it("is null above the first briefing, at the top of the page", () => {
    expect(briefingAt([600, 1400, 2200], 450)).toBeNull();
  });

  it("is the last briefing whose top has passed the reading line", () => {
    expect(briefingAt([-900, -100, 700], 450)).toBe(1);
    expect(briefingAt([-2000, -1200, -400], 450)).toBe(2);
  });

  it("lands on the right briefing after a jump, from positions alone", () => {
    // Far down, then straight back to the top: nothing carries over.
    expect(briefingAt([-3000, -2200, -1400], 450)).toBe(2);
    expect(briefingAt([620, 1420, 2220], 450)).toBeNull();
  });

  it("skips a briefing that is not on the page", () => {
    expect(briefingAt([-100, null, 900], 450)).toBe(0);
  });
});

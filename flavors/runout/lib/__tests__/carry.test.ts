import { describe, expect, it } from "vitest";

import { carryable, shareOnScreen, slugOfHref } from "../carry";

describe("carry", () => {
  it("measures how much of a box is on screen", () => {
    expect(shareOnScreen(100, 300, 800)).toBe(1);
    expect(shareOnScreen(-100, 100, 800)).toBe(0.5);
    expect(shareOnScreen(700, 900, 800)).toBe(0.5);
    expect(shareOnScreen(-400, -100, 800)).toBe(0);
    expect(shareOnScreen(900, 1200, 800)).toBe(0);
    expect(shareOnScreen(10, 10, 800)).toBe(0);
  });

  it("carries a sleeve only when at least half of it is on screen", () => {
    expect(carryable(-99, 101, 800)).toBe(true);
    expect(carryable(-101, 99, 800)).toBe(false);
    expect(carryable(-720, -520, 844)).toBe(false);
  });

  it("reads a release's slug from its path", () => {
    expect(slugOfHref("/projects/lipi")).toBe("lipi");
    expect(slugOfHref("/f/runout/projects/lipi/")).toBe("lipi");
    expect(slugOfHref("/projects/lipi?x=1#top")).toBe("lipi");
    expect(slugOfHref("/projects")).toBeNull();
    expect(slugOfHref(null)).toBeNull();
  });
});

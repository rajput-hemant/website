import {
  openingWords,
  panelsInView,
  partReading,
  restingStops,
  stepStop,
} from "@/flavors/raking/lib/handscroll";
import { describe, expect, it } from "vitest";

// Six panels; the scroll can roll 2000px, so panels 5 and 6 share its end.
const stops = restingStops([0, 480, 960, 1400, 2100, 2600], 2000);

describe("the handscroll's stops", () => {
  it("holds every stop inside the travel", () => {
    expect(stops).toEqual([0, 480, 960, 1400, 2000, 2000]);
  });

  it("rolls back one stop at a time from the end", () => {
    const seen: number[] = [];
    let left = 2000;
    for (;;) {
      const next = stepStop(stops, left, -1);
      if (next === null) break;
      seen.push(next);
      left = next;
    }
    expect(seen).toEqual([1400, 960, 480, 0]);
  });

  it("unrolls one stop at a time to the end, then stops", () => {
    const seen: number[] = [];
    let left = 0;
    for (;;) {
      const next = stepStop(stops, left, 1);
      if (next === null) break;
      seen.push(next);
      left = next;
    }
    expect(seen).toEqual([480, 960, 1400, 2000]);
  });

  it("steps from where the scroll is, between stops too", () => {
    expect(stepStop(stops, 700, 1)).toBe(960);
    expect(stepStop(stops, 700, -1)).toBe(480);
    expect(stepStop(stops, 1999, 1)).toBeNull();
  });

  it("reads the panels in view, both of them at the end", () => {
    expect(panelsInView(stops, 0)).toEqual([0, 0]);
    expect(panelsInView(stops, 1400)).toEqual([3, 3]);
    expect(panelsInView(stops, 2000)).toEqual([4, 5]);
    expect(partReading([3, 3], 6)).toBe("Part 4 of 6");
    expect(partReading([4, 5], 6)).toBe("Parts 5 and 6 of 6");
    expect(partReading([3, 5], 6)).toBe("Parts 4 to 6 of 6");
  });
});

describe("a part's opening words", () => {
  it("takes a short first clause whole", () => {
    expect(openingWords("It started life in Rust with Axum. Then more.")).toBe(
      "It started life in Rust with Axum"
    );
    expect(openingWords("Next.js 14 and TypeScript, Valtio for state.")).toBe(
      "Next.js 14 and TypeScript"
    );
  });

  it("cuts a long clause to its first words", () => {
    expect(
      openingWords("A music streaming web app in the spirit of the original")
    ).toBe("A music streaming web app in the\u2026");
  });

  it("is empty for an empty part", () => {
    expect(openingWords("   ")).toBe("");
  });
});

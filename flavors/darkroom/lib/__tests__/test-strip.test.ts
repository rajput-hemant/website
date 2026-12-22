import { STRIP_STEPS, testStrip } from "@/flavors/darkroom/lib/test-strip";
import { describe, expect, it } from "vitest";

const parts = ["prints", "back", "strip"];

describe("testStrip", () => {
  it("fills two sections out to five with the parts of the page", () => {
    expect(testStrip(["a", "b"], parts)).toEqual({
      steps: ["a", "b", "prints", "back", "strip"],
      unexposed: 0,
    });
  });

  it("leaves unexposed paper rather than inventing a step", () => {
    expect(testStrip(["a"], ["back"])).toEqual({
      steps: ["a", "back"],
      unexposed: 3,
    });
  });

  it("stops at five when there are more parts than room", () => {
    expect(testStrip(["a", "b", "c", "d"], parts).steps).toEqual([
      "a",
      "b",
      "c",
      "d",
      "prints",
    ]);
  });

  it("prints every section when there are five or more", () => {
    const six = ["a", "b", "c", "d", "e", "f"];
    expect(testStrip(six, parts)).toEqual({ steps: six, unexposed: 0 });
    expect(STRIP_STEPS).toBe(5);
  });
});

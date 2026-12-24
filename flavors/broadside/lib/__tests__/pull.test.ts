import {
  clampPull,
  linesOut,
  PULL_PAGE,
  PULL_STEP,
  pullByDrag,
  pullByKey,
  pullToShow,
} from "@/flavors/broadside/lib/pull";
import { describe, expect, it } from "vitest";

describe("pullByDrag", () => {
  it("moves the pull by the drag over the run's length, held to 0..1", () => {
    expect(pullByDrag(0.36, 128, 400)).toBeCloseTo(0.68);
    expect(pullByDrag(0.36, -80, 400)).toBeCloseTo(0.16);
    expect(pullByDrag(0.9, 400, 400)).toBe(1);
    expect(pullByDrag(0.1, -400, 400)).toBe(0);
  });

  it("stays put on a run with no length", () => {
    expect(pullByDrag(0.4, 50, 0)).toBe(0.4);
    expect(pullByDrag(Number.NaN, 50, 0)).toBe(0);
  });
});

describe("pullByKey", () => {
  it("pulls a hanging strip out with the down arrow and back with up", () => {
    expect(pullByKey(0.5, "ArrowDown", "down")).toBeCloseTo(0.5 + PULL_STEP);
    expect(pullByKey(0.5, "ArrowUp", "down")).toBeCloseTo(0.5 - PULL_STEP);
    expect(pullByKey(0.5, "PageDown", "down")).toBeCloseTo(0.5 + PULL_PAGE);
  });

  it("lays a sheet across the bed with the right arrow", () => {
    expect(pullByKey(0.5, "ArrowRight", "right")).toBeCloseTo(0.6);
    expect(pullByKey(0.5, "ArrowLeft", "right")).toBeCloseTo(0.4);
    expect(pullByKey(0.5, "PageUp", "right")).toBeCloseTo(0.75);
  });

  it("goes all the way with Home and End, and ignores other keys", () => {
    expect(pullByKey(0.5, "Home", "down")).toBe(0);
    expect(pullByKey(0.5, "End", "right")).toBe(1);
    expect(pullByKey(0.5, "Enter", "down")).toBeNull();
    expect(pullByKey(0.95, "ArrowDown", "down")).toBe(1);
  });
});

describe("linesOut and pullToShow", () => {
  const ends = [0.2, 0.4, 0.6, 0.8, 1];

  it("counts the lines a pull shows whole", () => {
    expect(linesOut(0, ends)).toBe(0);
    expect(linesOut(0.41, ends)).toBe(2);
    expect(linesOut(1, ends)).toBe(5);
  });

  it("pulls just far enough to show a line, never back in", () => {
    expect(pullToShow(0.3, 0.6)).toBeCloseTo(0.62);
    expect(linesOut(pullToShow(0.3, 0.6), ends)).toBe(3);
    expect(pullToShow(0.9, 0.4)).toBe(0.9);
    expect(pullToShow(0.5, 1)).toBe(1);
  });

  it("holds any value to 0..1", () => {
    expect(clampPull(-2)).toBe(0);
    expect(clampPull(3)).toBe(1);
  });
});

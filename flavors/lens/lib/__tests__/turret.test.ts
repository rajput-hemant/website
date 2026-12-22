import { describe, expect, it } from "vitest";

import { nearestTurn, objectiveAt, objectiveFor } from "../turret";

const hrefs = ["/", "/projects", "/work", "/ask"];

describe("turret", () => {
  it("finds the page a path is under", () => {
    expect(objectiveFor("/", hrefs)).toBe(0);
    expect(objectiveFor("/projects", hrefs)).toBe(1);
    expect(objectiveFor("/projects/lipi", hrefs)).toBe(1);
    expect(objectiveFor("/ask/page/2", hrefs)).toBe(3);
    expect(objectiveFor("/nowhere", hrefs)).toBe(-1);
    expect(objectiveFor("/projectsx", hrefs)).toBe(-1);
  });

  it("turns the short way round", () => {
    expect(nearestTurn(0, 1, 8)).toBe(1);
    expect(nearestTurn(0, 7, 8)).toBe(-1);
    expect(nearestTurn(15, 0, 8)).toBe(16);
    expect(nearestTurn(-3, 6, 8)).toBe(-2);
  });

  it("reads the objective at any turn", () => {
    expect(objectiveAt(-1, 8)).toBe(7);
    expect(objectiveAt(9.4, 8)).toBe(1);
    expect(objectiveAt(3, 0)).toBe(0);
  });
});

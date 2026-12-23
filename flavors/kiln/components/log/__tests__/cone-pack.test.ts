import { describe, expect, it } from "vitest";

import { bendsFor } from "../cone-pack";

describe("bendsFor", () => {
  it("has a finished firing's guide and firing cones down, the guard leaning", () => {
    expect(bendsFor(3, true)).toEqual([1, 1, 0.3]);
  });

  it("bends a firing still in the kiln with the months, never past its guard", () => {
    const early = bendsFor(2, false);
    const late = bendsFor(20, false);
    expect(late[0]).toBeGreaterThan(early[0]);
    expect(late[1]).toBeGreaterThan(early[1]);
    expect(bendsFor(400, false)).toEqual([1, 0.85, 0]);
    expect(bendsFor(-5, false)).toEqual([0, 0, 0]);
  });
});

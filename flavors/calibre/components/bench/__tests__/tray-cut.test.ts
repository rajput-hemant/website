import { describe, expect, it } from "vitest";

import { trayCut } from "../bench-tray";

describe("trayCut", () => {
  it("gives a much larger group the double well", () => {
    const cut = trayCut([4, 20, 3, 4, 7]);
    expect(cut.big).toBe(1);
    // Big well plus two beside it fill two rows; two more and the readout
    // make the third.
    expect(cut.lg).toBe("lg:col-span-1");
  });

  it("keeps even groups in plain threes", () => {
    const cut = trayCut([5, 6, 4, 5, 6]);
    expect(cut.big).toBe(-1);
    expect(cut.lg).toBe("lg:col-span-1");
    expect(cut.sm).toBe("sm:col-span-1");
  });

  it("gives the readout a row of its own when the last row is full", () => {
    expect(trayCut([3, 3, 3]).lg).toBe("lg:col-span-3");
  });
});

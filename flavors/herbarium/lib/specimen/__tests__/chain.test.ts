import { describe, expect, it } from "vitest";

import { chain } from "../plate";

describe("chain", () => {
  it("runs on where a stroke starts at the last one's end", () => {
    expect(chain(["M0 0L1 1", "M1 1L2 2", "M5 5L6 6"])).toBe(
      "M0 0L1 1L2 2M5 5L6 6"
    );
  });

  it("moves again after a closed run, and splits joined parts", () => {
    expect(chain(["M0 0L1 1ZM1 1L2 2"])).toBe("M0 0L1 1ZM1 1L2 2");
    expect(chain(["M0 0L1 1M1 1L3 3"])).toBe("M0 0L1 1L3 3");
  });
});

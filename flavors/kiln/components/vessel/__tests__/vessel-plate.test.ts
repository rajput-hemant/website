import { describe, expect, it } from "vitest";

import { speckleDots } from "../vessel-plate";

describe("speckleDots", () => {
  it("draws each dot as two half arcs round its centre", () => {
    expect(speckleDots([{ x: 1, y: -2, r: 0.5 }])).toBe(
      "M0.5 -2a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0"
    );
  });

  it("joins dots into one path and draws none for none", () => {
    const d = speckleDots([
      { x: 0, y: 0, r: 1 },
      { x: 10, y: 10, r: 0.3 },
    ]);
    expect(d.match(/M/g)).toHaveLength(2);
    expect(speckleDots([])).toBe("");
  });
});

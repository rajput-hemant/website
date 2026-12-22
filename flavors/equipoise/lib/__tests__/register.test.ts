import { describe, expect, it } from "vitest";

import { hangRegister } from "../register";

const months = [12, 9, 17, 11, 8, 16];
const SIDES: ("alternate" | "left")[] = ["alternate", "left"];

describe("hangRegister", () => {
  it("balances every arm: role months times its arm equals the rest's", () => {
    for (const sides of SIDES) {
      const hung = hangRegister(months, { sides, start: 50, reach: 44 });
      hung.forEach((h, i) => {
        const rest = months.slice(i + 1).reduce((s, m) => s + m, 0);
        if (rest === 0) {
          expect(h.a).toBe(0);
          return;
        }
        expect(h.a * (months[i] ?? 0)).toBeCloseTo(h.b * rest, 9);
      });
    }
  });

  it("hangs each arm from the end of the one above, inside the edges", () => {
    for (const sides of SIDES) {
      const hung = hangRegister(months, { sides, start: 80, reach: 70 });
      hung.forEach((h, i) => {
        if (i > 0) expect(h.pivot).toBeCloseTo(hung[i - 1]?.rest ?? -1, 9);
        expect(h.role).toBeGreaterThanOrEqual(6 - 1e-9);
        expect(h.role).toBeLessThanOrEqual(94 + 1e-9);
        expect(h.rest).toBeGreaterThanOrEqual(6 - 1e-9);
        expect(h.rest).toBeLessThanOrEqual(94 + 1e-9);
      });
    }
  });

  it("alternates sides on wide screens and keeps left on narrow ones", () => {
    expect(
      hangRegister(months, { sides: "alternate", start: 50, reach: 40 }).map(
        (h) => h.side
      )
    ).toEqual([-1, 1, -1, 1, -1, 1]);
    expect(
      hangRegister(months, { sides: "left", start: 88, reach: 60 }).every(
        (h) => h.side === -1
      )
    ).toBe(true);
  });

  it("hangs nothing for no roles, and one role straight from the wire", () => {
    expect(hangRegister([], { sides: "left", start: 50, reach: 40 })).toEqual(
      []
    );
    const [one] = hangRegister([0], { sides: "left", start: 50, reach: 40 });
    expect(one).toEqual({
      pivot: 50,
      a: 0,
      b: 0,
      side: -1,
      role: 50,
      rest: 50,
    });
  });
});

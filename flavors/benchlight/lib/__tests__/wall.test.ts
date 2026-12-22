import { signFor } from "@/flavors/benchlight/lib/neon/sign";
import { hangOf } from "@/flavors/benchlight/lib/wall";
import { describe, expect, it } from "vitest";

const sign = (name: string, index = 0) =>
  signFor(
    { slug: name, name, status: "active", stack: 2, featured: false },
    index
  );

describe("hanging a sign on the wall", () => {
  it("gives a long one-line sign more of the wall than a short one", () => {
    const long = hangOf(sign("Infinitunes"), 0);
    const short = hangOf(sign("Lipi"), 1);
    expect(long.aspect).toBeGreaterThan(short.aspect);
    expect(long.span).toBeGreaterThan(short.span);
    expect([3, 6]).toContain(long.small);
  });

  it("staggers the strikes and is repeatable", () => {
    const a = hangOf(sign("Calculator", 0), 0);
    const b = hangOf(sign("Calculator", 1), 1);
    expect(a.delay).not.toBe(b.delay);
    expect(hangOf(sign("Calculator", 0), 0)).toEqual(a);
    for (let i = 0; i < 12; i++) {
      const h = hangOf(sign("x", i), i);
      expect(Number.isFinite(h.aspect)).toBe(true);
      expect(h.delay).toBeGreaterThanOrEqual(0);
    }
  });
});

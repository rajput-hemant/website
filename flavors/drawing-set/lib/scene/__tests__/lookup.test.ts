import { indexOfId, memoLast } from "@/flavors/drawing-set/lib/scene/lookup";
import { describe, expect, it } from "vitest";

describe("indexOfId", () => {
  const list = [{ id: "a" }, { id: "b" }, { id: null }];

  it("finds an id, else -1", () => {
    expect(indexOfId(list, "b")).toBe(1);
    expect(indexOfId(list, "z")).toBe(-1);
  });

  it("never matches a missing id", () => {
    expect(indexOfId(list, null)).toBe(-1);
    expect(indexOfId(list, undefined)).toBe(-1);
    expect(indexOfId(list, "")).toBe(-1);
  });
});

describe("memoLast", () => {
  it("rebuilds only when the input changes", () => {
    let calls = 0;
    const double = memoLast((xs: readonly number[]) => {
      calls++;
      return xs.map((x) => x * 2);
    });
    const a = [1, 2];
    const first = double(a);
    expect(double(a)).toBe(first);
    expect(calls).toBe(1);
    expect(double([1, 2])).toEqual([2, 4]);
    expect(calls).toBe(2);
  });
});

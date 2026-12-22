import { faceOf, readingsOf } from "@/flavors/benchlight/lib/reading";
import { describe, expect, it } from "vitest";

import type { ProjectSection } from "@/lib/data/types";

const section = (
  id: string,
  text: string,
  heading?: string
): ProjectSection => ({
  id,
  ...(heading !== undefined ? { heading } : {}),
  body: [
    {
      _type: "block",
      _key: id,
      style: "normal",
      markDefs: [],
      children: [{ _type: "span", _key: `${id}s`, text, marks: [] }],
    },
  ],
});

describe("the two readings of a job", () => {
  it("reads headings first", () => {
    expect(faceOf(section("a", "anything", "Approach"))).toBe("off");
    expect(faceOf(section("b", "built with Rust", "Result"))).toBe("on");
    expect(faceOf(section("c", "anything", "Notes"))).toBe("on");
  });

  it("reads the making from a section's text when it has no heading", () => {
    expect(
      faceOf(section("a", "It is built with Next.js 14 and TypeScript."))
    ).toBe("off");
    expect(faceOf(section("b", "A music streaming web app."))).toBe("on");
  });

  it("keeps order and never leaves the lit reading empty", () => {
    const a = section("a", "A music app.");
    const b = section("b", "It is built with Next.js.");
    const c = section("c", "Written in Rust.");
    expect(readingsOf([a, b])).toEqual({ off: [b], on: [a] });
    expect(readingsOf([b, c])).toEqual({ off: [c], on: [b] });
    expect(readingsOf([])).toEqual({ off: [], on: [] });
  });
});

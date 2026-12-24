import { caseCss, caseSorts, sortKey } from "@/flavors/broadside/lib/case";
import { describe, expect, it } from "vitest";

const p = (slug: string, stack: string[]) => ({
  slug,
  name: slug.toUpperCase(),
  stack,
});

describe("sortKey", () => {
  it("is CSS safe", () => {
    expect(sortKey("Next.js")).toBe("next-js");
    expect(sortKey("Tailwind CSS")).toBe("tailwind-css");
    expect(sortKey("C++")).toBe("c");
    expect(sortKey("...")).toBe("sort");
  });
});

describe("caseSorts", () => {
  const catalogue = [
    p("a", ["Next.js", "TypeScript"]),
    p("b", ["TypeScript", "Hono"]),
    p("c", ["Rust", "typescript"]),
    p("d", ["Rust", "Flutter"]),
    p("e", ["Next.js"]),
  ];

  it("keeps the sorts two or more lines share, most used first", () => {
    const sorts = caseSorts(catalogue);
    expect(sorts.map((s) => s.name)).toEqual(["TypeScript", "Next.js", "Rust"]);
    expect(sorts[0]?.slugs).toEqual(["a", "b", "c"]);
    expect(sorts[0]?.names).toEqual(["A", "B", "C"]);
  });

  it("counts a sort once per line and caps the case", () => {
    expect(caseSorts([p("a", ["Go", "Go"]), p("b", ["Go"])])[0]?.slugs).toEqual(
      ["a", "b"]
    );
    expect(caseSorts(catalogue, 2, 1)).toHaveLength(1);
    expect(caseSorts([p("a", ["Go"])])).toEqual([]);
  });

  it("leaves out a sort that sets the same lines as one before it", () => {
    const sorts = caseSorts([
      p("a", ["Next.js", "Tailwind CSS", "Rust"]),
      p("b", ["Next.js", "Tailwind CSS"]),
      p("c", ["Rust"]),
    ]);
    expect(sorts.map((s) => s.name)).toEqual(["Next.js", "Rust"]);
  });

  it("never gives two sorts one key", () => {
    const sorts = caseSorts([
      p("a", ["C#", "C++"]),
      p("b", ["C#", "C++"]),
      p("c", ["C#"]),
    ]);
    expect(new Set(sorts.map((s) => s.key)).size).toBe(2);
  });
});

describe("caseCss", () => {
  it("stands a picked sort's lines wide, keyed on its radio", () => {
    const css = caseCss([
      { key: "rust", name: "Rust", slugs: ["c", "d"], names: ["C", "D"] },
    ]);
    expect(css).toContain("#bs-sort-rust:checked");
    expect(css).toContain('[data-slug="c"],[data-slug="d"]');
    expect(css).toContain("font-stretch:118%");
  });

  it("leaves out slugs a selector cannot hold", () => {
    expect(
      caseCss([{ key: "x", name: "X", slugs: ['a"]{}'], names: ["A"] }])
    ).toBe("");
  });
});

import { describe, expect, it } from "vitest";

import { glazeChart, nameSpans, ownSpans } from "../glaze-chart";

const projects = [
  { slug: "one", name: "One", stack: ["TypeScript", "Next.js"] },
  { slug: "two", name: "Two", stack: ["typescript ", "Go"] },
  { slug: "three", name: "Three", stack: ["Rust"] },
];

describe("glazeChart", () => {
  const rows = glazeChart(
    [
      { id: "lang", title: "Languages", items: ["TypeScript", "Go", "Zig"] },
      { id: "none", title: "Empty", items: [] },
    ],
    projects
  );

  it("drops empty groups and keeps the order as written", () => {
    expect(rows.map((r) => r.id)).toEqual(["lang"]);
    expect(rows[0]?.chips.map((c) => c.name)).toEqual([
      "TypeScript",
      "Go",
      "Zig",
    ]);
  });

  it("lists the pieces whose stack names a chip, whatever the case", () => {
    const [ts, go, zig] = rows[0]?.chips ?? [];
    expect(ts?.pieces.map((p) => p.slug)).toEqual(["one", "two"]);
    expect(go?.pieces.map((p) => p.name)).toEqual(["Two"]);
    expect(zig?.pieces).toEqual([]);
  });

  it("gives every chip in a group its own glaze", () => {
    const glazes = rows[0]?.chips.map((c) => c.glaze) ?? [];
    expect(new Set(glazes).size).toBe(glazes.length);
  });
});

describe("nameSpans", () => {
  it("finds every whole-name match, case-insensitive", () => {
    const text = "Go and go, never Google or Golang.";
    expect(nameSpans(text, "Go")).toEqual([
      [0, 2],
      [7, 9],
    ]);
  });

  it("takes a name with dots and one followed by a version or a stop", () => {
    expect(nameSpans("Built on Next.js 14.", "Next.js")).toEqual([[9, 16]]);
    expect(nameSpans("Written in Next.js.", "Next.js")).toEqual([[11, 18]]);
  });

  it("finds nothing for an empty name", () => {
    expect(nameSpans("anything", " ")).toEqual([]);
  });
});

describe("ownSpans", () => {
  const others = ["React", "React Query", "Go"];

  it("leaves a longer material's name to that material", () => {
    const text = "React, React Native, React Query and React.";
    expect(ownSpans(text, "React", others)).toEqual([
      [0, 5],
      [37, 42],
    ]);
    expect(ownSpans(text, "React Query", others)).toEqual([[21, 32]]);
  });
});

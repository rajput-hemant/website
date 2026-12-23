import { describe, expect, it } from "vitest";

import { richText } from "@/content/fallback/rich-text";

import {
  names,
  quotesFor,
  sentences,
  testTiles,
  TILE_GLAZES,
  tileGlaze,
} from "../tiles";

const notes = [
  {
    id: "one",
    heading: "Built",
    body: richText(
      "It is built with Next.js and TypeScript. Postgres runs through Drizzle ORM.",
      "Jotai manages client state; Next.js renders the pages."
    ),
  },
  {
    id: "two",
    body: richText("We later added C and C++ bindings. Go was not used."),
  },
];

describe("tileGlaze", () => {
  it("gives a material the same glaze whatever its case or padding", () => {
    expect(tileGlaze("TypeScript")).toBe(tileGlaze("  typescript "));
    expect(TILE_GLAZES).toContain(tileGlaze("Rust"));
  });

  it("spreads a real stack over more than one glaze", () => {
    const used = new Set(
      ["Next.js", "TypeScript", "Tailwind CSS", "Drizzle", "Jotai", "Hono"].map(
        tileGlaze
      )
    );
    expect(used.size).toBeGreaterThan(1);
  });
});

describe("sentences", () => {
  it("splits on full stops without breaking dotted names", () => {
    expect(sentences("It uses Next.js today. And more!")).toEqual([
      "It uses Next.js today.",
      "And more!",
    ]);
  });

  it("returns nothing for empty text", () => {
    expect(sentences("   ")).toEqual([]);
  });
});

describe("names", () => {
  it("matches whole names only", () => {
    expect(names("Go was not used.", "Go")).toBe(true);
    expect(names("A good tool.", "Go")).toBe(false);
    expect(names("C and C++ bindings.", "C++")).toBe(true);
    expect(names("Built with Next.js.", "Next.js")).toBe(true);
    expect(names("Built with Nextjs.", "Next.js")).toBe(false);
  });

  it("ignores case and survives regex characters in the name", () => {
    expect(names("typescript everywhere", "TypeScript")).toBe(true);
    expect(names("a (b) c", "(b)")).toBe(true);
    expect(names("anything", "")).toBe(false);
  });
});

describe("quotesFor", () => {
  it("quotes the sentences that name the material, in order, at most two", () => {
    expect(quotesFor(notes, "Next.js")).toEqual([
      "It is built with Next.js and TypeScript.",
      "Jotai manages client state; Next.js renders the pages.",
    ]);
    expect(quotesFor(notes, "Next.js", 1)).toHaveLength(1);
  });

  it("returns nothing for a material the notes never name", () => {
    expect(quotesFor(notes, "Svelte")).toEqual([]);
  });
});

describe("testTiles", () => {
  it("keeps recipe order and parts, and quotes the notes", () => {
    const tiles = testTiles(
      [
        { material: "Next.js", parts: 60 },
        { material: "Svelte", parts: 40 },
      ],
      notes
    );
    expect(tiles.map((t) => [t.material, t.parts])).toEqual([
      ["Next.js", 60],
      ["Svelte", 40],
    ]);
    expect(tiles[0]?.quotes).toHaveLength(2);
    expect(tiles[1]?.quotes).toEqual([]);
    expect(tiles[1]?.glaze).toBe(tileGlaze("Svelte"));
  });
});

import { describe, expect, it } from "vitest";

import { richText } from "@/content/fallback/rich-text";

import {
  clauses,
  names,
  quotesFor,
  sentences,
  splitAtName,
  testTiles,
  TILE_GLAZES,
  tileGlaze,
  tileGlazes,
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
    expect(tiles[1]?.beside).toBeNull();
  });

  it("never quotes one clause on two tiles, and points to the tile that does", () => {
    const shared = [
      {
        id: "built",
        body: richText(
          "It is built with Next.js 14 and TypeScript, styled with Tailwind CSS and shadcn/ui."
        ),
      },
    ];
    const tiles = testTiles(
      [
        { material: "Next.js", parts: 40 },
        { material: "TypeScript", parts: 30 },
        { material: "Tailwind CSS", parts: 20 },
        { material: "shadcn/ui", parts: 10 },
      ],
      shared,
      "tenmoku"
    );
    expect(tiles.map((t) => t.quotes)).toEqual([
      ["It is built with Next.js 14 and TypeScript\u2026"],
      [],
      ["\u2026styled with Tailwind CSS and shadcn/ui."],
      [],
    ]);
    expect(tiles.map((t) => t.beside)).toEqual([
      null,
      "Next.js",
      null,
      "Tailwind CSS",
    ]);
    const quotes = tiles.flatMap((t) => t.quotes);
    expect(new Set(quotes).size).toBe(quotes.length);
  });
});

describe("tileGlazes", () => {
  it("gives every tile its own glaze, never the pot's", () => {
    const stack = [
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "shadcn/ui",
      "Jotai",
    ];
    for (const own of TILE_GLAZES) {
      const rack = tileGlazes(stack, own);
      expect(rack).toHaveLength(stack.length);
      expect(new Set(rack).size).toBe(stack.length);
      expect(rack).not.toContain(own);
    }
  });

  it("starts from the name's own glaze when it is free", () => {
    expect(tileGlazes(["Rust"])).toEqual([tileGlaze("Rust")]);
  });

  it("comes round again past the shelf, still never the pot's own", () => {
    const stack = Array.from({ length: 12 }, (_, i) => `tool ${i}`);
    const rack = tileGlazes(stack, "ash");
    expect(rack).not.toContain("ash");
    expect(new Set(rack.slice(0, 7)).size).toBe(7);
  });
});

describe("clauses", () => {
  it("cuts a sentence at its commas with an ellipsis at each cut", () => {
    expect(clauses("One, two; three.")).toEqual([
      "One\u2026",
      "\u2026two\u2026",
      "\u2026three.",
    ]);
    expect(clauses("Whole.")).toEqual(["Whole."]);
  });
});

describe("splitAtName", () => {
  it("finds the name as written, whole words only", () => {
    expect(splitAtName("Built with next.js 14.", "Next.js")).toEqual([
      "Built with ",
      "next.js",
      " 14.",
    ]);
    expect(splitAtName("A good tool.", "Go")).toBeNull();
  });
});

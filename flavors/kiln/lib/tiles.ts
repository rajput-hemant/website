import { blockText } from "@/lib/data/sections";
import type { ProjectSection } from "@/lib/data/types";

import type { RecipeLine } from "./catalogue";
import type { GlazeId } from "./vessel/glaze";
import { hash } from "./vessel/random";

/**
 * Glaze test tiles: one small fired tile per material in the recipe (the
 * stack), each glazed with a recipe from the shelf chosen by the material's
 * own name, so a tool keeps its tile across every pot. Choosing a tile dips
 * the pot in that glaze, and the tile reads out what the maker's notes say
 * about the material, quoted, never written for it.
 */

/** The shelf the tiles draw from, in a fixed order so a name always lands on one glaze. */
export const TILE_GLAZES: readonly GlazeId[] = [
  "celadon",
  "tenmoku",
  "shino",
  "ash",
  "chun",
  "tin",
  "kaki",
  "dolomite",
];

export type TestTile = {
  material: string;
  parts: number;
  glaze: GlazeId;
  /** Sentences of the notes that name the material, in order, as written. */
  quotes: string[];
};

/** The glaze a material's tile is dipped in, from its name alone. */
export function tileGlaze(material: string): GlazeId {
  const key = material.trim().toLowerCase();
  return TILE_GLAZES[hash(key) % TILE_GLAZES.length] ?? "celadon";
}

/** Splits running text into sentences at `.`, `!` or `?` followed by a space and a capital or digit. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Whether `sentence` names `material`: the whole name, case-insensitive,
 * not inside a longer word ("Bun" is not in "Bundle"), and with a version
 * after it allowed ("Next.js 14").
 */
export function names(sentence: string, material: string): boolean {
  const word = material.trim();
  if (!word) return false;
  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}])${escape(word)}(?=$|[^\\p{L}\\p{N}]|\\.(?:\\s|$))`,
    "iu"
  );
  return pattern.test(sentence);
}

/** The sentences of the notes that name `material`, at most `limit`. */
export function quotesFor(
  sections: readonly ProjectSection[],
  material: string,
  limit = 2
): string[] {
  const found: string[] = [];
  for (const section of sections) {
    for (const block of section.body) {
      for (const sentence of sentences(blockText(block))) {
        if (names(sentence, material) && !found.includes(sentence)) {
          found.push(sentence);
          if (found.length >= limit) return found;
        }
      }
    }
  }
  return found;
}

/** The recipe as test tiles, in recipe order. */
export function testTiles(
  recipe: readonly RecipeLine[],
  sections: readonly ProjectSection[]
): TestTile[] {
  return recipe.map((line) => ({
    material: line.material,
    parts: line.parts,
    glaze: tileGlaze(line.material),
    quotes: quotesFor(sections, line.material),
  }));
}

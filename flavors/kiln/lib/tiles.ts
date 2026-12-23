import { blockText } from "@/lib/data/sections";
import type { ProjectSection } from "@/lib/data/types";

import type { RecipeLine } from "./catalogue";
import type { GlazeId } from "./vessel/glaze";
import { hash } from "./vessel/random";

/**
 * Glaze test tiles: one small fired tile per material in the recipe (the
 * stack), each glazed with a recipe from the shelf, seeded by the
 * material's own name and never the pot's own glaze or a glaze another
 * tile on the rack already shows. Choosing a tile dips the pot in that
 * glaze, and the tile reads out the clause of the maker's notes that names
 * the material, quoted, never written for it, and never the clause another
 * tile already quotes.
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
  /**
   * Clauses of the notes that name the material, in order, as written; an
   * ellipsis marks where a clause was cut from its sentence.
   */
  quotes: string[];
  /** The material whose tile already quotes the only clause naming this one. */
  beside: string | null;
};

/** The glaze a material's tile is dipped in, from its name alone. */
export function tileGlaze(material: string): GlazeId {
  const key = material.trim().toLowerCase();
  return TILE_GLAZES[hash(key) % TILE_GLAZES.length] ?? "celadon";
}

/**
 * The rack's glazes, one per material in order: each starts from its
 * name's own glaze and walks the shelf to the next one that is neither the
 * pot's `own` nor already on the rack. Past the shelf's eight, glazes come
 * round again, still never the pot's own.
 */
export function tileGlazes(
  materials: readonly string[],
  own: GlazeId | null = null
): GlazeId[] {
  const n = TILE_GLAZES.length;
  const used = new Set<GlazeId>();
  return materials.map((material) => {
    const start = hash(material.trim().toLowerCase()) % n;
    let fallback: GlazeId | null = null;
    for (let k = 0; k < n; k++) {
      const glaze = TILE_GLAZES[(start + k) % n];
      if (!glaze || glaze === own) continue;
      fallback ??= glaze;
      if (used.has(glaze)) continue;
      used.add(glaze);
      return glaze;
    }
    return fallback ?? tileGlaze(material);
  });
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

/**
 * The clauses of a sentence, split at commas, semicolons and colons, each
 * with an ellipsis where it was cut: "…styled with Tailwind CSS." A
 * sentence with one clause comes back whole.
 */
export function clauses(sentence: string): string[] {
  const parts = sentence
    .split(/(?<=[,;:])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.map((part, i) => {
    const head = i > 0 ? "\u2026" : "";
    const tail = i < parts.length - 1 ? `${part.slice(0, -1)}\u2026` : part;
    return head + tail;
  });
}

/**
 * Where `material` sits in `text`: the text before it, the name as
 * written, and the rest; null when the text does not name it.
 */
export function splitAtName(
  text: string,
  material: string
): [string, string, string] | null {
  const word = material.trim();
  if (!word) return null;
  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}])(${escape(word)})(?=$|[^\\p{L}\\p{N}]|\\.(?:\\s|$))`,
    "iu"
  );
  const match = pattern.exec(text);
  const name = match?.[2];
  if (!match || name === undefined) return null;
  const at = match.index + (match[1]?.length ?? 0);
  return [text.slice(0, at), name, text.slice(at + name.length)];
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

/**
 * The recipe as test tiles, in recipe order, against the pot's `own`
 * glaze. Each tile quotes up to two clauses that name its material and no
 * earlier tile has quoted; a material named only beside another (one
 * clause, "Next.js and TypeScript") points to that tile instead of
 * repeating its words.
 */
export function testTiles(
  recipe: readonly RecipeLine[],
  sections: readonly ProjectSection[],
  own: GlazeId | null = null
): TestTile[] {
  const glazes = tileGlazes(
    recipe.map((line) => line.material),
    own
  );
  const all = sections.flatMap((section) =>
    section.body.flatMap((block) => sentences(blockText(block)))
  );
  /** Clause text to the material whose tile quotes it. */
  const quoted = new Map<string, string>();
  return recipe.map((line, i) => {
    const quotes: string[] = [];
    let beside: string | null = null;
    for (const sentence of all) {
      if (quotes.length >= 2) break;
      if (!names(sentence, line.material)) continue;
      for (const clause of clauses(sentence)) {
        if (quotes.length >= 2) break;
        if (!names(clause, line.material) || quotes.includes(clause)) continue;
        const owner = quoted.get(clause);
        if (owner !== undefined) {
          beside ??= owner;
          continue;
        }
        quotes.push(clause);
      }
    }
    for (const clause of quotes) quoted.set(clause, line.material);
    return {
      material: line.material,
      parts: line.parts,
      glaze: glazes[i] ?? tileGlaze(line.material),
      quotes,
      beside: quotes.length > 0 ? null : beside,
    };
  });
}

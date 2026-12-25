import type { Project, SkillGroup } from "@/lib/data/types";

import { tileGlazes } from "./tiles";
import type { GlazeId } from "./vessel/glaze";

/**
 * The glaze chart beside the resume: a board of test chips, one per skill
 * the maker lists, each group a line blend down the shelf's glazes. A
 * chip's pieces are the projects whose stack names it, as written; picking
 * a chip marks every place the fair copy names it.
 */

export type GlazeChip = {
  name: string;
  glaze: GlazeId;
  pieces: { slug: string; name: string }[];
};

export type GlazeRow = { id: string; title: string; chips: GlazeChip[] };

const key = (s: string) => s.trim().toLowerCase();

export function glazeChart(
  skills: readonly SkillGroup[],
  projects: readonly Pick<Project, "slug" | "name" | "stack">[]
): GlazeRow[] {
  return skills
    .filter((group) => group.items.length > 0)
    .map((group) => {
      const glazes = tileGlazes(group.items);
      return {
        id: group.id,
        title: group.title,
        chips: group.items.map((name, i) => ({
          name,
          glaze: glazes[i] ?? "celadon",
          pieces: projects
            .filter((p) => p.stack.some((s) => key(s) === key(name)))
            .map((p) => ({ slug: p.slug, name: p.name })),
        })),
      };
    });
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Where `text` names `name`: [start, end) offsets of each whole-name match,
 * case-insensitive, never inside a longer word ("Go" is not in "Google"),
 * with a version after it allowed ("Next.js 14").
 */
export function nameSpans(text: string, name: string): [number, number][] {
  const word = name.trim();
  if (!word) return [];
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])${escape(word)}(?=$|[^\\p{L}\\p{N}]|\\.(?:\\s|$))`,
    "giu"
  );
  const spans: [number, number][] = [];
  for (const match of text.matchAll(pattern)) {
    const start = match.index;
    spans.push([start, start + match[0].length]);
  }
  return spans;
}

/** Names that hold a shorter one but are no chip of their own. */
const COMPOUNDS = ["React Native"];

/**
 * `nameSpans` less the places where another, longer name holds the match:
 * "React" is not named by "React Native" when that is a material of its own.
 */
export function ownSpans(
  text: string,
  name: string,
  others: readonly string[]
): [number, number][] {
  const held = [...others, ...COMPOUNDS]
    .filter((other) => other.trim().length > name.trim().length)
    .flatMap((other) => nameSpans(text, other));
  return nameSpans(text, name).filter(
    ([start, end]) => !held.some(([from, to]) => from <= start && end <= to)
  );
}

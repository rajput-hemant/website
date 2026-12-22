import { PHENOLOGY_ORDER, phenologyWords } from "./herbarium";
import type { Phenology } from "./specimen/grow";

/**
 * The dichotomous key to the collection, as a flora prints one: numbered
 * couplets of two contrasting leads, each lead going on to another couplet
 * or ending at a specimen. It is a pure function of the projects' own data
 * (phenology, year, stack, live site, name), so every lead is true of every
 * specimen beneath it and nothing is typed in by hand.
 *
 * At each couplet the character that splits the remaining specimens most
 * evenly is used, so the key is as short as the data allows. Couplets are
 * numbered depth first, the way an indented key is printed: lead a's whole
 * branch comes before lead b's.
 */

export type KeySpecimen = {
  slug: string;
  name: string;
  phenology: Phenology;
  year: number | null;
  stack: readonly string[];
  live: boolean;
};

export type KeyLead = {
  /** The character as the key prints it: "In flower". */
  text: string;
  /** What it means plainly: "active". */
  gloss: string;
  /** The specimens this lead keeps, in catalogue order. */
  slugs: string[];
  /** The next couplet's number, or null when the lead ends at one specimen. */
  to: number | null;
};

export type Couplet = {
  n: number;
  /** The couplet that leads here, or null for the first. */
  from: number | null;
  a: KeyLead;
  b: KeyLead;
};

type Character = {
  /** Lower is preferred when two characters split equally well. */
  rank: number;
  test: (s: KeySpecimen) => boolean;
  a: { text: string; gloss: string };
  b: { text: string; gloss: string };
};

const list = (words: readonly string[]) =>
  words.length <= 1
    ? (words[0] ?? "")
    : `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;

const stackGloss = (most: number) =>
  most <= 0
    ? "no technologies listed in its stack"
    : most === 1
      ? "at most one technology in its stack"
      : `at most ${most} technologies in its stack`;

const lower = (word: string) => word.charAt(0).toLowerCase() + word.slice(1);

/** Every character that would split `set` into two non-empty halves. */
function characters(set: readonly KeySpecimen[]): Character[] {
  const out: Character[] = [];
  const phenologies = PHENOLOGY_ORDER.filter((p) =>
    set.some((s) => s.phenology === p)
  );
  // Shipping (in flower or in leaf) against the rest, then one phase alone.
  const shipping = (p: Phenology) => p === "flowering" || p === "leafing";
  const shipped = phenologies.filter(shipping);
  const resting = phenologies.filter((p) => !shipping(p));
  if (shipped.length > 0 && resting.length > 0) {
    out.push({
      rank: 0,
      test: (s) => shipping(s.phenology),
      a: {
        text: list(
          shipped.map((p, i) =>
            i ? lower(phenologyWords[p].word) : phenologyWords[p].word
          )
        ),
        gloss: `still shipping: ${list(shipped.map((p) => lower(phenologyWords[p].meaning)))}`,
      },
      b: {
        text: list(
          resting.map((p, i) =>
            i ? lower(phenologyWords[p].word) : phenologyWords[p].word
          )
        ),
        gloss: list(resting.map((p) => lower(phenologyWords[p].meaning))),
      },
    });
  }
  for (const p of phenologies) {
    const rest = phenologies.filter((q) => q !== p);
    if (rest.length === 0) continue;
    out.push({
      rank: 1,
      test: (s) => s.phenology === p,
      a: {
        text: phenologyWords[p].word,
        gloss: lower(phenologyWords[p].meaning),
      },
      b: {
        text: list(
          rest.map((q, i) =>
            i ? lower(phenologyWords[q].word) : phenologyWords[q].word
          )
        ),
        gloss: list(rest.map((q) => lower(phenologyWords[q].meaning))),
      },
    });
  }

  // Collected by a year: only when every specimen here is dated.
  if (set.every((s) => s.year !== null)) {
    const years = [...new Set(set.map((s) => s.year ?? 0))].sort(
      (x, y) => x - y
    );
    for (const year of years.slice(0, -1)) {
      out.push({
        rank: 2,
        test: (s) => (s.year ?? 0) <= year,
        a: {
          text: `Collected in ${year} or before`,
          gloss: `started ${year} or earlier`,
        },
        b: { text: `Collected after ${year}`, gloss: `started after ${year}` },
      });
    }
  }

  // The size of its habitat: the technologies in its stack.
  const sizes = [...new Set(set.map((s) => s.stack.length))].sort(
    (x, y) => x - y
  );
  for (const size of sizes.slice(1)) {
    out.push({
      rank: 3,
      test: (s) => s.stack.length >= size,
      a: {
        text: `Habitat of ${size} or more associated species`,
        gloss: `${size} or more technologies in its stack`,
      },
      b: {
        text: `Habitat of fewer than ${size}`,
        gloss: stackGloss(size - 1),
      },
    });
  }

  // Growing with one technology or without it.
  const techs = [...new Set(set.flatMap((s) => s.stack))].sort((x, y) =>
    x.localeCompare(y)
  );
  for (const tech of techs) {
    const has = (s: KeySpecimen) => s.stack.includes(tech);
    if (set.every(has)) continue;
    out.push({
      rank: 4,
      test: has,
      a: { text: `Growing with ${tech}`, gloss: `${tech} in its stack` },
      b: { text: `Growing without ${tech}`, gloss: `no ${tech} in its stack` },
    });
  }

  out.push({
    rank: 5,
    test: (s) => s.live,
    a: { text: "Seen growing in the open", gloss: "has a live site" },
    b: { text: "Known only from the sheet", gloss: "no live site" },
  });

  // The last resort, always true and always splitting: the common name.
  const names = set.map((s) => s.name).sort((x, y) => x.localeCompare(y));
  const pivot = names[Math.floor(names.length / 2)];
  if (pivot !== undefined) {
    out.push({
      rank: 6,
      test: (s) => s.name.localeCompare(pivot) < 0,
      a: {
        text: `Common name before ${pivot} in the alphabet`,
        gloss: "by name",
      },
      b: { text: `Common name from ${pivot} on`, gloss: "by name" },
    });
  }

  return out.filter((c) => {
    const kept = set.filter(c.test).length;
    return kept > 0 && kept < set.length;
  });
}

/** The character that halves `set` most evenly, the earlier rank on a tie. */
function bestCharacter(set: readonly KeySpecimen[]): Character | null {
  let best: Character | null = null;
  let bestScore = Infinity;
  for (const c of characters(set)) {
    const kept = set.filter(c.test).length;
    const score = Math.abs(set.length - 2 * kept);
    if (
      score < bestScore ||
      (score === bestScore && best && c.rank < best.rank)
    ) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}

/** The whole key, couplets in printed order (couplet n is at index n - 1). */
export function buildKey(specimens: readonly KeySpecimen[]): Couplet[] {
  const couplets: Couplet[] = [];

  function branch(
    set: readonly KeySpecimen[],
    from: number | null
  ): number | null {
    if (set.length <= 1) return null;
    const character = bestCharacter(set);
    if (!character) return null;
    const n = couplets.length + 1;
    const keptA = set.filter(character.test);
    const keptB = set.filter((s) => !character.test(s));
    const couplet: Couplet = {
      n,
      from,
      a: { ...character.a, slugs: keptA.map((s) => s.slug), to: null },
      b: { ...character.b, slugs: keptB.map((s) => s.slug), to: null },
    };
    couplets.push(couplet);
    couplet.a.to = branch(keptA, n);
    couplet.b.to = branch(keptB, n);
    return n;
  }

  branch(specimens, null);
  return couplets;
}

export type KeyStep = { couplet: number; lead: "a" | "b" };

/** Where a path of choices leads: the couplet to answer next, or the one specimen left. */
export function walkKey(
  couplets: readonly Couplet[],
  path: readonly KeyStep[],
  all: readonly string[]
): { couplet: Couplet | null; slugs: readonly string[] } {
  let couplet = couplets[0] ?? null;
  let slugs: readonly string[] = all;
  for (const step of path) {
    if (!couplet || couplet.n !== step.couplet) break;
    const lead = couplet[step.lead];
    slugs = lead.slugs;
    couplet = lead.to === null ? null : (couplets[lead.to - 1] ?? null);
  }
  return { couplet, slugs };
}

/** The couplet's printed label for a lead: "3a". */
export const leadLabel = (couplet: number, lead: "a" | "b") =>
  `${couplet}${lead}`;

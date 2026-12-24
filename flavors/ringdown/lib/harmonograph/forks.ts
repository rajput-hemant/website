import { reachOf, type Figure } from "./figure";
import { hashString, sequence } from "./hash";

/**
 * The resume's rack of tuning forks, one for each group of skills, as
 * Lissajous set two forks at right angles and watched the spot of light
 * the pair drew. A fork's tines are as long as its group is large (the
 * length goes as the square root of the count), and a fork's pitch falls
 * as the square of its tines' length, so a group's pitch is inversely as
 * its count. The fork of the smallest group sounds highest; it is the
 * reference every other fork is struck against.
 */
export type ForkSource = { id: string; title: string; count: number };

export type Fork = {
  id: string;
  title: string;
  /** How many skills the group names (at least 1). */
  count: number;
  /** The tines' length, 0.42 (the smallest group) to 1 (the largest). */
  tine: number;
  /** The reference's pitch to this fork's, folded into one octave, in lowest terms. */
  ratio: readonly [number, number];
  /** Octaves folded away to bring the pair inside one octave. */
  octaves: number;
  /** The fork every other is struck against. */
  reference: boolean;
};

/** Swings of the slower fork the figure runs for, and what is left at the end. */
export const FORK_SWINGS = 16;
const FORK_REST = 0.18;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** The rack: one fork per group, in the groups' order. */
export function forksFor(groups: readonly ForkSource[]): Fork[] {
  const counts = groups.map((g) =>
    Number.isFinite(g.count) ? Math.max(1, Math.round(g.count)) : 1
  );
  if (counts.length === 0) return [];
  const least = Math.min(...counts);
  const most = Math.max(...counts);
  const ref = counts.indexOf(least);
  return groups.map((g, i) => {
    const count = counts[i] ?? 1;
    // The reference sounds count : least times this fork's pitch; fold
    // whole octaves away so the pair sits inside one octave.
    let den = least;
    let octaves = 0;
    while (count >= den * 2) {
      den *= 2;
      octaves++;
    }
    const k = gcd(count, den);
    const share = most === least ? 1 : Math.sqrt(count / most);
    const floor = Math.sqrt(least / most);
    const tine =
      most === least ? 1 : 0.42 + (0.58 * (share - floor)) / (1 - floor);
    return {
      id: g.id,
      title: g.title,
      count,
      tine,
      ratio: [count / k, den / k],
      octaves,
      reference: i === ref,
    };
  });
}

/** "5 : 3". */
export const forkRatioText = (f: Pick<Fork, "ratio">) =>
  `${f.ratio[0]} : ${f.ratio[1]}`;

const OCTAVE_WORDS = ["", "one octave", "two octaves", "three octaves"];

/** "in unison", "a 4 : 3", "5 : 3, two octaves down". */
export function forkIntervalText(f: Fork): string {
  const [p, q] = f.ratio;
  const base = p === q ? "in unison" : forkRatioText(f);
  if (f.octaves === 0) return base;
  const words = OCTAVE_WORDS[f.octaves] ?? `${f.octaves} octaves`;
  return `${base}, ${words} down`;
}

/**
 * The figure the pair draws: the reference across (x) and the struck fork
 * along (y), at their folded ratio, the struck fork a hair off true (seeded
 * by the group's id) so the figure turns as it dies, as a real pair does.
 */
export function forkFigure(f: Fork, index: number): Figure {
  const seed = hashString(`fork:${f.id}`);
  const next = sequence(seed);
  const [p, q] = f.ratio;
  const damp = -Math.log(FORK_REST) / FORK_SWINGS;
  const detune = (next() - 0.5) * 0.008;
  const x = { amp: 1, freq: p / q, phase: next() * Math.PI * 2, damp };
  const y = { amp: 1, freq: 1 + detune, phase: 0, damp };
  return {
    index,
    slug: `fork-${f.id}`,
    name: f.title,
    status: "maintained",
    year: null,
    featured: false,
    ratio: f.ratio,
    x,
    y,
    table: null,
    swings: FORK_SWINGS,
    years: 0,
    rest: FORK_REST,
    reach: reachOf({ x, y, table: null }),
    seed,
  };
}

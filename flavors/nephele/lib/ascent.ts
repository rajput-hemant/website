import type { Cloud } from "./atlas/cloud";

/**
 * The ascent (Projects): the page is a column of air climbed from the
 * ground. Every project's cloud stands at its own height (halfway between
 * its base and its summit), so the plates are met in order of altitude,
 * not register order, and the air between them is as deep as the climb.
 * Pure and deterministic: the server lays the column out with it and the
 * page's scroll reads it back.
 */

/** The altitude a cloud is met at, km: halfway up it. */
export const levelOf = (c: Pick<Cloud, "base" | "top">) => (c.base + c.top) / 2;

/** The clouds in the order a climb meets them: lowest level first, ties by register. */
export function ascentOrder<T extends Pick<Cloud, "base" | "top" | "index">>(
  clouds: readonly T[]
): T[] {
  return [...clouds].sort(
    (a, b) => levelOf(a) - levelOf(b) || a.index - b.index
  );
}

/** The top of the column, km: the tropopause over the middle latitudes. */
export const CEILING = 13;

/** The étages as an observer's manual bounds them, km (temperate latitudes). */
export const ETAGES: readonly { name: string; from: number; to: number }[] = [
  { name: "Low étage", from: 0, to: 2 },
  { name: "Middle étage", from: 2, to: 7 },
  { name: "High étage", from: 7, to: CEILING },
];

/** The étage an altitude is in. */
export function etageAt(km: number): string {
  for (const e of ETAGES) if (km < e.to) return e.name;
  return "Above the weather";
}

/**
 * The air before each band, in steps of the viewport (svh): as deep as
 * the climb from the band below, from none to `most`. The first band's is
 * the climb from the ground.
 */
export function airBefore(
  levels: readonly number[],
  perKm = 9,
  most = 60
): number[] {
  return levels.map((level, i) => {
    const below = i === 0 ? 0 : (levels[i - 1] ?? 0);
    const climb = Math.max(0, level - below);
    return Math.round(Math.min(most, climb * perKm));
  });
}

/** Where the étage boundaries fall between bands: the bands they open, by boundary. */
export function boundariesBefore(levels: readonly number[]): (string | null)[] {
  return levels.map((level, i) => {
    const below = i === 0 ? 0 : (levels[i - 1] ?? 0);
    let crossed: string | null = null;
    for (const e of ETAGES) {
      if (e.from > 0 && below < e.from && level >= e.from) crossed = e.name;
    }
    return crossed;
  });
}

/**
 * The altitude at a place in the climb. `pos` counts bands: band `i` runs
 * from `i` to `i + 1` and is met at its middle, where the reading is its
 * level. Before the first band the climb starts from the ground (at `-1`);
 * past the last it rises a little more toward the ceiling.
 */
export function altitudeAt(pos: number, levels: readonly number[]): number {
  const n = levels.length;
  if (n === 0) return 0;
  const first = levels[0] ?? 0;
  if (pos <= -1) return 0;
  if (pos <= 0.5) return ((pos + 1) / 1.5) * first;
  const last = levels[n - 1] ?? first;
  if (pos >= n - 0.5) {
    const over = Math.min(1, (pos - (n - 0.5)) / 1.5);
    return last + over * Math.max(0, Math.min(CEILING, last + 1.5) - last);
  }
  const i = Math.floor(pos - 0.5);
  const t = pos - 0.5 - i;
  const a = levels[i] ?? first;
  const b = levels[i + 1] ?? a;
  return a + (b - a) * t;
}

/** The band in hand at `pos`: the one the reading line is in, clamped to the column. */
export const bandAt = (pos: number, count: number) =>
  count === 0 ? -1 : Math.max(0, Math.min(count - 1, Math.floor(pos)));

/**
 * Where the reading line is in a band laid out between `top` and
 * `bottom` (px from the viewport's top): the band's index plus the share
 * of it already climbed, for `bandPos`.
 */
export function positionIn(
  tops: ArrayLike<number>,
  bottoms: ArrayLike<number>,
  line: number
): number {
  const n = tops.length;
  if (n === 0) return -1;
  const firstTop = tops[0] ?? 0;
  const firstBottom = bottoms[0] ?? firstTop + 1;
  if (line < firstTop) {
    const h = Math.max(1, firstBottom - firstTop);
    return Math.max(-1, (line - firstTop) / h);
  }
  for (let i = 0; i < n; i++) {
    const top = tops[i] ?? 0;
    const bottom = bottoms[i] ?? top;
    if (line < bottom || i === n - 1) {
      const h = Math.max(1, bottom - top);
      return i + Math.min(1.99, Math.max(0, (line - top) / h));
    }
  }
  return n - 1;
}

/** "4.2 km" with a fixed tenth; under a kilometre in metres, as an altimeter reads. */
export function reading(km: number): string {
  if (km < 1) return `${Math.round(km * 100) * 10} m`;
  return `${km.toFixed(1)} km`;
}

/**
 * The plates' rings on the tape, gathered where they would stack: a plate
 * met within `gap` km of the middle of the group below it joins that
 * group's ring, set at the middle of their levels, so consecutive rings
 * stand at least `gap` apart and none is drawn over another. Lowest first.
 */
export function ringGroups<T extends { level: number }>(
  marks: readonly T[],
  gap = 0.9
): { at: number; members: T[] }[] {
  const sorted = [...marks].sort((a, b) => a.level - b.level);
  const groups: { at: number; members: T[] }[] = [];
  for (const mark of sorted) {
    const last = groups.at(-1);
    if (last && mark.level - last.at < gap) {
      last.members.push(mark);
      last.at += (mark.level - last.at) / last.members.length;
    } else groups.push({ at: mark.level, members: [mark] });
  }
  return groups;
}

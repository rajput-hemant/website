/**
 * The pilot balloon (Ask): the observer's pibal ascent. A small balloon
 * is filled to its lift and let go, and the theodolite follows it, a
 * reading a minute; plotted from above on the board, each ascent is a
 * track drifting away from the station with the wind.
 *
 * Here every letter received is an ascent that has been made: a reading
 * for its opening message and one for each answer under it, so the
 * longer the correspondence the further its track runs. Which way it
 * drifts and how it veers comes from the letter's slug, so a track is
 * always drawn the same. The letter being written is the balloon at the
 * station: it fills as the letter grows, and when the letter is sent it
 * is let go. Pure, so the server draws the board and the page's binder
 * sights the theodolite and fills the balloon by the same numbers.
 */
import { hashString, sequence } from "./atlas/hash";

/** The board's own units: a square viewBox, the station at its centre. */
export const PB_SIZE = 400;
export const PB_C = 200;
export const PB_R = 176;

/** Readings plotted at most, so the longest correspondence still stays on the board. */
export const MAX_READINGS = 8;

export type Point = { x: number; y: number };

export type Ascent = {
  slug: string;
  /** The bearing it drifted toward, degrees clockwise from north. */
  bearing: number;
  readings: number;
  points: Point[];
};

const round = (n: number) => Math.round(n * 10) / 10;

/** The point at a bearing (degrees from north, clockwise) and distance from the station. */
export const polar = (bearing: number, distance: number): Point => {
  const a = (bearing * Math.PI) / 180;
  return {
    x: round(PB_C + Math.sin(a) * distance),
    y: round(PB_C - Math.cos(a) * distance),
  };
};

/**
 * The track of one ascent: `readings` minutes, starting from the station
 * on its bearing and veering a little each minute, as the wind turns
 * with height. A step is a share of the board's radius at its longest, so
 * no track runs off the board.
 */
export const PB_STEP = (PB_R - 24) / (MAX_READINGS * 1.15);

/**
 * The board's scale: a reading's step for the longest track it must hold,
 * so the longest correspondence reaches near the rim (never fewer than
 * three readings to the rim, so a single letter is not flung out).
 */
export const stepFor = (longest: number) =>
  (PB_R - 24) /
  (Math.min(MAX_READINGS, Math.max(3, Math.floor(longest))) * 1.15);

export function trackOf(
  seed: string,
  readings: number,
  step = PB_STEP
): Ascent {
  const rand = sequence(hashString(seed));
  const n = Math.min(MAX_READINGS, Math.max(1, Math.floor(readings)));
  const bearing = Math.round(rand() * 360) % 360;
  const veer = (rand() - 0.5) * 18;
  const points: Point[] = [];
  let b = bearing;
  let x = PB_C;
  let y = PB_C;
  for (let k = 0; k < n; k++) {
    b += veer * (0.6 + rand() * 0.8);
    const s = step * (0.85 + rand() * 0.3);
    const a = (b * Math.PI) / 180;
    x += Math.sin(a) * s;
    y -= Math.cos(a) * s;
    points.push({ x: round(x), y: round(y) });
  }
  return { slug: seed, bearing, readings: n, points };
}

/** The ascents of the letters received: a reading for the letter and one for each answer. */
export function ascentsOf(
  letters: readonly { slug: string; replies: readonly unknown[] }[]
): { step: number; ascents: Ascent[] } {
  const readings = letters.map((l) => 1 + l.replies.length);
  const step = stepFor(Math.max(0, ...readings));
  return {
    step,
    ascents: letters.map((l, i) => trackOf(l.slug, readings[i] ?? 1, step)),
  };
}

/** The track as a path from the station through every reading. */
export const pathOf = (points: readonly Point[]) =>
  `M${PB_C} ${PB_C}` + points.map((p) => `L${p.x} ${p.y}`).join("");

/** The bearing of a point seen from the station, degrees clockwise from north. */
export function bearingOf(x: number, y: number): number {
  const deg = (Math.atan2(x - PB_C, PB_C - y) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/** The bearing of an ascent's last reading, where the theodolite was last laid. */
export function sightOf(ascent: Pick<Ascent, "points">): number {
  const last = ascent.points[ascent.points.length - 1];
  return last ? bearingOf(last.x, last.y) : 0;
}

/** The difference between two bearings, the short way round, degrees. */
export const bearingGap = (a: number, b: number) => {
  const d = ((((a - b) % 360) + 540) % 360) - 180;
  return Math.abs(d);
};

/** The ascent the theodolite is laid nearest to at a bearing, or -1 with none. */
export function nearest(sights: readonly number[], bearing: number): number {
  let best = -1;
  let gap = Infinity;
  sights.forEach((s, i) => {
    const g = bearingGap(s, bearing);
    if (g < gap) {
      gap = g;
      best = i;
    }
  });
  return best;
}

/**
 * The balloon's lift, 0 to 1, from the letter's length: it starts to fill
 * at the first character and is full at the most a letter may hold.
 */
export const liftOf = (chars: number, max: number) =>
  Math.min(1, Math.max(0, chars / Math.max(1, max)));

/** The balloon's radius on the board, seen from above, for a lift. */
export const balloonR = (lift: number) => round(6 + 20 * Math.sqrt(lift));

/** Whether the letter is long enough to send, so the balloon may be let go. */
export const readyAt = (chars: number, min: number) => chars >= min;

/** A running sentence counts a reading again after this many characters. */
export const READING_CHARS = 140;

/**
 * The readings the letter being written has made so far: one for each
 * sentence it holds (a stop, a question, an exclamation or a line break
 * ends one), and a long sentence another for every 140 characters, so a
 * letter in one breath still climbs. A reading needs at least a word.
 */
export function draftReadings(text: string): number {
  let n = 0;
  for (const piece of text.split(/[.!?]+(?=\s|$)|\n+/)) {
    const words = piece.trim();
    if (words.length < 2) continue;
    n += Math.max(1, Math.ceil(words.length / READING_CHARS));
  }
  return n;
}

/** The most readings the board can plot at its scale before the rim. */
export const readingsAt = (step: number) =>
  Math.max(1, Math.min(MAX_READINGS, Math.floor((PB_R - 24) / (step * 1.15))));

/** Years of the log plotted at most, while no letter has gone up. */
export const MAX_SOUNDINGS = 6;

export type Sounding = { year: string; entries: number };

/**
 * The station's own soundings, for a board no letter has reached yet:
 * each year of the log is an ascent the station made itself, a reading for
 * each entry that year, newest first. Read from the log's dates only, so
 * nothing is plotted that the log does not hold; an empty log plots none.
 */
export function soundingsOf(log: readonly { date: string }[]): Sounding[] {
  const counts = new Map<string, number>();
  for (const { date } of log) {
    const year = date.slice(0, 4);
    if (!/^\d{4}$/.test(year)) continue;
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }
  return [...counts]
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, MAX_SOUNDINGS)
    .map(([year, entries]) => ({ year, entries }));
}

/** The soundings' tracks, at a scale for the longest. */
export function soundingAscents(soundings: readonly Sounding[]): {
  step: number;
  ascents: Ascent[];
} {
  const step = stepFor(Math.max(0, ...soundings.map((s) => s.entries)));
  return {
    step,
    ascents: soundings.map((s) => trackOf(`log-${s.year}`, s.entries, step)),
  };
}

/**
 * The bearing the rings are numbered on: clear of the compass points, and
 * of those left the one farthest from every plotted reading, so a numeral
 * never sits on a track.
 */
export function ringBearing(ascents: readonly Ascent[]): number {
  const plotted = ascents.flatMap((a) =>
    a.points.map((p) => bearingOf(p.x, p.y))
  );
  let best = 135;
  let room = -1;
  for (const b of [135, 45, 225, 315, 112.5, 157.5, 67.5, 22.5]) {
    const gap = Math.min(180, ...plotted.map((t) => bearingGap(t, b)));
    if (gap > room) {
      best = b;
      room = gap;
    }
  }
  return best;
}

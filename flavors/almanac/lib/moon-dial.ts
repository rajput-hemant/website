/**
 * The moon dial on the correspondence desk, as a longcase clock carries it:
 * a painted disc behind an arched window, turned half a turn per lunation,
 * so the moon rises from behind the left hemisphere at new, stands at the
 * top at full and sets behind the right one. Nights are counted in whole
 * UTC days and read at 18:00 UT, the evening a letter is entered. Pure.
 */

import { lunations, moonPhase, NEW_MOON, SYNODIC } from "./moon";

export const DAY = 86_400_000;
/** The hour a night is read at, UT. */
const EVENING = 18 * 3_600_000;

/** The night (a UTC day number) an instant falls in. */
export const nightOf = (ms: number) => Math.floor(ms / DAY);

/** The instant a night is read at. */
export const nightDate = (night: number) => new Date(night * DAY + EVENING);

/** The moon's age on a night, in days since new. */
export const moonAge = (night: number) => moonPhase(nightDate(night)) * SYNODIC;

/**
 * The disc's turn for a night, degrees clockwise: half a turn per
 * lunation, counted from the lunation of `base` so the numbers stay small,
 * and -90 at new (the moon behind the left hemisphere), 0 at full.
 */
export function discTurn(night: number, base: number): number {
  const from = Math.floor(lunations(nightDate(base)));
  return (lunations(nightDate(night)) - from) * 180 - 90;
}

export const PHASES: readonly string[] = [
  "New moon",
  "First quarter",
  "Full moon",
  "Last quarter",
];

export type PhaseMark = { name: string; night: number };

const nightAtLunation = (t: number) => nightOf(NEW_MOON + t * SYNODIC * DAY);

/** The four principal phases of the lunation a night falls in, in order. */
export function principalPhases(night: number): PhaseMark[] {
  let n = Math.floor(lunations(nightDate(night)));
  // A new moon falls a few hours after the evening its night is read at:
  // that night already belongs to the lunation it opens.
  if (nightAtLunation(n + 1) === night) n += 1;
  return PHASES.map((name, k) => ({
    name,
    night: nightAtLunation(n + k / 4),
  }));
}

/** The next principal phase after a night (`dir` 1) or the last before it (-1). */
export function stepPhase(night: number, dir: 1 | -1): PhaseMark {
  const q = lunations(nightDate(night)) * 4;
  let k = dir === 1 ? Math.floor(q) + 1 : Math.ceil(q) - 1;
  // A phase that falls on this very night is not a step.
  for (let guard = 0; guard < 3; guard += 1) {
    const at = nightAtLunation(k / 4);
    if (at !== night) {
      return { name: PHASES[((k % 4) + 4) % 4] ?? "New moon", night: at };
    }
    k += dir;
  }
  return { name: "New moon", night };
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Thu 24 Dec 2026", the same on the server and in any browser. */
export function nightLabel(night: number): string {
  const d = nightDate(night);
  return `${WEEKDAYS[d.getUTCDay()] ?? ""} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()] ?? ""} ${d.getUTCFullYear()}`;
}

/** "24 Dec", for a phase's button. */
export function shortNight(night: number): string {
  const d = nightDate(night);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()] ?? ""}`;
}

/** How a night stands to tonight, in words. */
export function relativeNight(night: number, tonight: number): string {
  const d = night - tonight;
  if (d === 0) return "tonight";
  if (d === -1) return "last night";
  if (d === 1) return "tomorrow night";
  return d < 0 ? `${-d} nights ago` : `in ${d} nights`;
}

export type DialLetter = { slug: string; label: string; night: number };

/** Letters received on a night. */
export const lettersOn = (letters: readonly DialLetter[], night: number) =>
  letters.filter((l) => l.night === night);

/**
 * The nights the dial turns through: from the earliest letter's night (or
 * one lunation back when the register is empty) to one lunation ahead.
 */
export function dialRange(
  letters: readonly DialLetter[],
  tonight: number
): { min: number; max: number } {
  const lunation = Math.round(SYNODIC);
  const earliest = letters.reduce(
    (min, l) => Math.min(min, l.night),
    tonight - lunation
  );
  return {
    min: Math.min(earliest, tonight - lunation),
    max: tonight + lunation,
  };
}

/** The letter night nearest after (1) or before (-1) a night, if any. */
export function stepLetter(
  letters: readonly DialLetter[],
  night: number,
  dir: 1 | -1
): number | null {
  let best: number | null = null;
  for (const l of letters) {
    const ahead = dir === 1 ? l.night > night : l.night < night;
    if (!ahead) continue;
    if (best === null || (dir === 1 ? l.night < best : l.night > best)) {
      best = l.night;
    }
  }
  return best;
}

/**
 * One almanac, one date: the date the reader last set on any instrument
 * (the sundial's year, a sight on the sextant, a night on the moon dial,
 * the planisphere's ring, the transit needle's month), held for the visit
 * so the next instrument opens on it. Kept in memory only: a fresh load
 * starts from each instrument's own default, so the server's first paint
 * and the hydrated page always agree. Pure apart from that one cell.
 */

export type Instrument =
  | "sundial"
  | "sextant"
  | "moon dial"
  | "planisphere"
  | "transit needle"
  /** The dome on Home: it follows a date, and never sets one. */
  | "dome";

export type AlmanacDate = {
  /** A decimal year: 2023.5 is the middle of 2023. */
  year: number;
  from: Instrument;
  /** How the instrument that set it named the date, for the next one. */
  label: string;
};

let held: AlmanacDate | null = null;

/** The date carried from another instrument, if one was set this visit. */
export function carriedDate(by: Instrument): AlmanacDate | null {
  return held && held.from !== by ? held : null;
}

/** Sets the almanac's date from an instrument the reader just moved. */
export function carryDate(year: number, from: Instrument, label: string) {
  if (Number.isFinite(year)) held = { year, from, label };
}

/** Forgets the date (for tests). */
export function clearDate() {
  held = null;
}

/** The index of the value nearest `year` among `values`, or -1 when empty. */
export function nearestIndex(values: readonly number[], year: number): number {
  let best = -1;
  let gap = Infinity;
  values.forEach((v, i) => {
    const d = Math.abs(v - year);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}

/**
 * "Opened on 2023, the date set on the sundial."; "Opened on 2021, for
 * Mar 2021, ..." where the instrument reads the date coarser or finer;
 * and, where it has nothing on that date, "Opened on 2022, the nearest it
 * reads to 2020, the date set on the sundial."
 */
export function carriedNote(
  date: AlmanacDate,
  shown: string = date.label
): string {
  const set = `the date set on the ${date.from}`;
  if (!shown || shown === date.label) return `Opened on ${date.label}, ${set}.`;
  // A coarser or finer reading of the same date: 2021 for Mar 2021.
  if (date.label.includes(shown) || shown.includes(date.label))
    return `Opened on ${shown}, for ${date.label}, ${set}.`;
  return `Opened on ${shown}, the nearest it reads to ${date.label}, ${set}.`;
}

/**
 * The figure a year turns the dome to: the one dated nearest it (its middle,
 * as the sundial reads a year), the later on a tie; null when none is dated.
 */
export function figureFor<T extends { year: number | null }>(
  figures: readonly T[],
  year: number
): T | null {
  let best: T | null = null;
  let gap = Infinity;
  for (const f of figures) {
    if (f.year === null) continue;
    const d = Math.abs(f.year + 0.5 - year);
    if (d <= gap) {
      gap = d;
      best = f;
    }
  }
  return best;
}

/** The decimal year of an instant (UTC). */
export function yearOf(ms: number): number {
  const y = new Date(ms).getUTCFullYear();
  const a = Date.UTC(y, 0, 1);
  const b = Date.UTC(y + 1, 0, 1);
  return y + (ms - a) / (b - a);
}

/** The instant a decimal year names (UTC). */
export function instantOf(year: number): number {
  const y = Math.floor(year);
  const a = Date.UTC(y, 0, 1);
  const b = Date.UTC(y + 1, 0, 1);
  return a + (year - y) * (b - a);
}

/**
 * The dial of the log: a horizontal garden sundial whose hour lines are the
 * years of the observing log, the first year early in the morning and the
 * latest late in the afternoon. The gnomon is cut for the planisphere's
 * latitude, so the hour lines and the shadow's length follow the real
 * dialling formulae (at the equinox, when the sun's declination is nil):
 * an hour line stands at atan(sin lat * tan h) from the noon line, and the
 * shadow of a gnomon of height g is g / tan(altitude). Pure.
 */

import { LATITUDE } from "./planisphere";

export type DialEntry = {
  id: string;
  date: string;
  text: string;
  category: string;
  link?: string | undefined;
};

export type DialYear = {
  year: number;
  entries: DialEntry[];
  /** Hours from noon the year's line stands for: negative is morning. */
  hour: number;
  /** The line's angle from the noon line, degrees, clockwise (east is right). */
  angle: number;
};

/** The day the dial spans, hours either side of noon. */
export const DIAL_HOURS = 5;

const RAD = Math.PI / 180;

/** An hour line's angle from the noon line on a horizontal dial, degrees. */
export function lineAngle(hour: number, lat: number = LATITUDE): number {
  const h = hour * 15 * RAD;
  return Math.atan2(Math.sin(lat * RAD) * Math.sin(h), Math.cos(h)) / RAD;
}

/** The sun's altitude at the equinox, `hour` hours from noon, degrees. */
export function sunAltitude(hour: number, lat: number = LATITUDE): number {
  const s = Math.cos(lat * RAD) * Math.cos(hour * 15 * RAD);
  return Math.asin(Math.max(-1, Math.min(1, s))) / RAD;
}

/**
 * The shadow of a gnomon `height` tall, `hour` hours from noon, never
 * longer than `max` (a low sun throws a shadow off the dial).
 */
export function shadowLength(
  hour: number,
  height: number,
  max: number,
  lat: number = LATITUDE
): number {
  const alt = sunAltitude(hour, lat);
  if (alt <= 0.5) return max;
  return Math.min(max, height / Math.tan(alt * RAD));
}

/** The year of an ISO date, or null when it has none. */
const yearOf = (date: string) => {
  const y = Number(date.slice(0, 4));
  return Number.isInteger(y) && y > 0 ? y : null;
};

/**
 * Every year from the log's first entry to its latest, oldest first, with
 * its entries (newest first, as the log reads) and its line on the dial. A
 * year with no entry keeps its line, so the hours stay even.
 */
export function dialYears(
  entries: readonly DialEntry[],
  lat: number = LATITUDE
): DialYear[] {
  const years = entries
    .map((e) => yearOf(e.date))
    .filter((y): y is number => y !== null);
  if (years.length === 0) return [];
  const first = Math.min(...years);
  const last = Math.max(...years);
  const n = last - first + 1;
  return Array.from({ length: n }, (_, i) => {
    const year = first + i;
    const hour = n === 1 ? 0 : -DIAL_HOURS + (2 * DIAL_HOURS * i) / (n - 1);
    return {
      year,
      entries: entries
        .filter((e) => yearOf(e.date) === year)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date)),
      hour,
      angle: lineAngle(hour, lat),
    };
  });
}

/** The hour the shadow reads at the dial's setting `index`, between years. */
export function hourAt(years: readonly DialYear[], index: number): number {
  if (years.length === 0) return 0;
  const i = Math.max(0, Math.min(years.length - 1, index));
  const lo = Math.floor(i);
  const hi = Math.min(years.length - 1, lo + 1);
  const a = years[lo]?.hour ?? 0;
  const b = years[hi]?.hour ?? a;
  return a + (b - a) * (i - lo);
}

/** "two entries", "one entry", "no entry", for the readout. */
export function entriesText(n: number, spell: (n: number) => string): string {
  if (n === 0) return "no entry";
  return `${spell(n)} ${n === 1 ? "entry" : "entries"}`;
}

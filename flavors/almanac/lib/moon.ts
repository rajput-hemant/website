/**
 * The moon's phase for a date, as an almanac prints it beside each day:
 * the mean synodic month from a known new moon (6 January 2000, 18:14 UT).
 * Good to within about a day, which is all a log's glyph needs. Pure.
 */

export const SYNODIC = 29.530588853;
export const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY = 86_400_000;

/**
 * Synodic months since the reference new moon, unwrapped: the phase is its
 * fraction, and it grows without a jump, so a dial driven by it never spins
 * back a turn at a new moon.
 */
export const lunations = (date: Date) =>
  (date.getTime() - NEW_MOON) / DAY / SYNODIC;

/** The phase as a fraction of the synodic month: 0 new, 0.5 full. */
export function moonPhase(date: Date): number {
  const days = (date.getTime() - NEW_MOON) / DAY;
  const p = (days % SYNODIC) / SYNODIC;
  return p < 0 ? p + 1 : p;
}

/** The lit fraction of the disc, 0 to 1. */
export const illumination = (phase: number) =>
  (1 - Math.cos(2 * Math.PI * phase)) / 2;

const NAMES = [
  "New moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
];

/** The phase's name, in eighths centred on the four principal phases. */
export const phaseName = (phase: number) =>
  NAMES[Math.floor((((phase * 8 + 0.5) % 8) + 8) % 8)] ?? "New moon";

/**
 * The lit part of a moon of radius `r` centred at (r, r), as SVG path data:
 * a half disc on the lit limb closed by the terminator, an ellipse whose
 * width follows the phase. Waxing is lit on the right (as seen from the
 * north).
 */
export function moonPath(phase: number, r: number): string {
  const p = ((phase % 1) + 1) % 1;
  if (illumination(p) < 0.01) return "";
  const waxing = p < 0.5;
  // Terminator half-width: r at new and full, 0 at the quarters.
  const k = Math.cos(2 * Math.PI * p);
  const tx = Math.abs(k) * r;
  const top = `${r} 0`;
  const bottom = `${r} ${2 * r}`;
  const limb = waxing ? 1 : 0;
  // The terminator bulges toward the lit limb when the moon is a crescent.
  const crescent = k > 0;
  const term = waxing === crescent ? 0 : 1;
  return `M${top}A${r} ${r} 0 0 ${limb} ${bottom}A${tx.toFixed(2)} ${r} 0 0 ${term} ${top}Z`;
}

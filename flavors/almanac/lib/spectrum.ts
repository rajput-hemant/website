/**
 * The register through the spectroscope: the instruments' light split into
 * a spectrum, red at the left as Fraunhofer drew the sun's, with a dark
 * line for every mounting (piece of apparatus) the register names. The
 * lines take Fraunhofer's own letters and wavelengths, in an order that
 * spreads them across the band (C, F, D, G, E, H, B, then K), so the
 * first mounting named is the line C at 656.3 nm. A line is as dark and as
 * broad as the number of instruments that use its mounting. Pure.
 */

/** Fraunhofer's lines in the order they are given out, nm. */
export const FRAUNHOFER: readonly { letter: string; nm: number }[] = [
  { letter: "C", nm: 656.3 },
  { letter: "F", nm: 486.1 },
  { letter: "D", nm: 589.3 },
  { letter: "G", nm: 430.8 },
  { letter: "E", nm: 527.0 },
  { letter: "H", nm: 396.8 },
  { letter: "B", nm: 686.7 },
  { letter: "K", nm: 393.4 },
];

/** The band drawn, nm: red end, violet end. */
export const RED_NM = 720;
export const VIOLET_NM = 380;

export type SpectrumSource = {
  slug: string;
  title: string;
  year: number;
  tags: readonly string[];
};

export type SpectralLine = {
  /** The mounting's name as the register gives it. */
  name: string;
  letter: string;
  nm: number;
  /** Instruments that use it, 1-based register numbers, in register order. */
  used: number[];
};

/**
 * One line per distinct mounting, in first-named order, up to as many as
 * Fraunhofer lettered here (the rest are left off the band). Names are
 * matched without regard to case or surrounding space.
 */
export function linesFor(sources: readonly SpectrumSource[]): SpectralLine[] {
  const lines: SpectralLine[] = [];
  const seen = new Map<string, SpectralLine>();
  sources.forEach((s, i) => {
    for (const raw of s.tags) {
      const name = raw.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const known = seen.get(key);
      if (known) {
        if (!known.used.includes(i + 1)) known.used.push(i + 1);
        continue;
      }
      const slot = FRAUNHOFER[lines.length];
      if (!slot) continue;
      const line = { name, letter: slot.letter, nm: slot.nm, used: [i + 1] };
      seen.set(key, line);
      lines.push(line);
    }
  });
  return lines;
}

/** A wavelength's place across the band, 0 at the red end to 1 at violet. */
export function bandAt(nm: number): number {
  return Math.min(1, Math.max(0, (RED_NM - nm) / (RED_NM - VIOLET_NM)));
}

/** The line nearest a place across the band (0..1), or -1 with no lines. */
export function nearestLine(
  lines: readonly SpectralLine[],
  at: number
): number {
  let best = -1;
  let gap = Infinity;
  lines.forEach((l, i) => {
    const d = Math.abs(bandAt(l.nm) - at);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}

/** A line's breadth in band units: one instrument fine, more darker and broader. */
export function lineBreadth(line: SpectralLine, most: number): number {
  const share = most > 0 ? line.used.length / most : 1;
  return 2 + 4 * share;
}

/**
 * The colour of light at a wavelength, as sRGB hex (after Bruton's
 * approximation), fading toward both ends of the eye's range.
 */
export function spectralHex(nm: number): string {
  if (!(nm >= 380 && nm <= 780)) return "#000000";
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = (440 - nm) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = (510 - nm) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = (645 - nm) / 65;
  } else if (nm <= 780) {
    r = 1;
  }
  const fade =
    nm < 420
      ? 0.3 + (0.7 * (nm - 380)) / 40
      : nm > 700
        ? 0.3 + (0.7 * (780 - nm)) / 80
        : 1;
  const hex = (v: number) =>
    Math.round(255 * Math.pow(Math.max(0, v * fade), 0.8))
      .toString(16)
      .padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** "656.3 nm". */
export const nmText = (nm: number) => `${nm.toFixed(1)} nm`;

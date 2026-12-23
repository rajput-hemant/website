/**
 * A project's spectrum: one emission line per tool in its stack, the way a
 * spectroscope shows an element by its lines. It encodes the stack and
 * nothing else: where a line sits is a stable hash of the tool's name (so
 * Next.js sits at the same wavelength on every plate it appears on), and
 * how strong it is follows the tool's place in the stack, first listed
 * brightest. Two plates that share tools share lines.
 */

export type SpectrumLine = {
  /** The tool, as the project lists it. */
  name: string;
  /** Position across the band, 0 (violet, 400 nm) to 1 (red, 680 nm). */
  at: number;
  /** The line's wavelength in nanometres, rounded. */
  nm: number;
  /** The colour of that wavelength, as `#rrggbb`. */
  color: string;
  /** 1 for the first tool listed, falling to 0.45 for the last. */
  weight: number;
};

const VIOLET = 400;
const RED = 680;
/** The closest two lines may sit, as a share of the band. */
const GAP = 0.035;

/** FNV-1a over the lower-cased name: stable across runs and machines. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (const ch of text.toLowerCase()) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 0xffffffff;
}

const hex = (v: number) =>
  Math.round(Math.max(0, Math.min(1, v)) * 255)
    .toString(16)
    .padStart(2, "0");

/**
 * The colour of a wavelength between 380 and 780 nm (after Dan Bruton's
 * approximation), dimmed toward the ends where the eye sees less.
 */
export function wavelengthColor(nm: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) {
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
  } else {
    r = 1;
  }
  const fall =
    nm < 420
      ? 0.3 + (0.7 * (nm - 380)) / 40
      : nm > 700
        ? 0.3 + (0.7 * (780 - nm)) / 80
        : 1;
  const gamma = (v: number) => (v > 0 ? Math.pow(v * fall, 0.8) : 0);
  return `#${hex(gamma(r))}${hex(gamma(g))}${hex(gamma(b))}`;
}

/** The stack's lines, left to right; repeated tools are counted once. */
export function spectrumLines(stack: readonly string[]): SpectrumLine[] {
  const seen = new Set<string>();
  const tools = stack.filter((name) => {
    const key = name.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const last = Math.max(1, tools.length - 1);
  const lines = tools.map((name, i) => ({
    name,
    at: 0.04 + hash(name) * 0.92,
    weight: tools.length === 1 ? 1 : 1 - (0.55 * i) / last,
  }));
  // Lines that would print on top of each other are eased apart, in order,
  // then the run is pulled back inside the band if it was pushed past it.
  lines.sort((a, b) => a.at - b.at);
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1];
    const line = lines[i];
    if (prev && line && line.at - prev.at < GAP) line.at = prev.at + GAP;
  }
  const over = (lines.at(-1)?.at ?? 0) - 0.97;
  if (over > 0) {
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      const next = lines[i + 1];
      if (!line) continue;
      const cap = next ? next.at - GAP : 0.97;
      line.at = Math.max(0.03, Math.min(line.at, cap));
    }
  }
  return lines.map((line) => {
    const nm = Math.round(VIOLET + line.at * (RED - VIOLET));
    return {
      name: line.name,
      at: Math.round(line.at * 1000) / 1000,
      nm,
      color: wavelengthColor(nm),
      weight: Math.round(line.weight * 100) / 100,
    };
  });
}

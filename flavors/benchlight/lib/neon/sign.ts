import { bendable, GLYPHS, SPACE, TRACK } from "./font";
import {
  dist,
  lengthOf,
  pt,
  roundCorners,
  sample,
  sharpTurns,
  type Pt,
} from "./path";

/** What a sign is made from: the parts of a project that choose it. */
export type SignSource = {
  slug: string;
  name: string;
  status: string;
  /** How many tools the project names. */
  stack: number;
  featured: boolean;
};

/**
 * A gas in a glass. Neon glows red-orange in clear glass; argon with a
 * drop of mercury glows blue, and through a phosphor coat or a coloured
 * glass it takes their colour. `warm` is how it lights: neon at once,
 * mercury dim and lilac until its vapour comes up.
 */
export type Fill = {
  key: "neon-clear" | "mercury-clear" | "mercury-warm" | "mercury-canary";
  gas: "Neon" | "Argon-mercury";
  glass: "clear" | "warm white phosphor" | "canary";
  /** The lit tube's light, and its hot core. */
  lit: string;
  core: string;
  /** The tube unlit by day: clear, milky with phosphor, or tinted. */
  cold: string;
  coat: boolean;
  warm: "neon" | "mercury";
};

export const FILLS: Readonly<Record<Fill["key"], Fill>> = {
  "neon-clear": {
    key: "neon-clear",
    gas: "Neon",
    glass: "clear",
    lit: "#ff4d1f",
    core: "#ffd7c2",
    cold: "#d9e1df",
    coat: false,
    warm: "neon",
  },
  "mercury-clear": {
    key: "mercury-clear",
    gas: "Argon-mercury",
    glass: "clear",
    lit: "#3b9bff",
    core: "#dcefff",
    cold: "#d9e1df",
    coat: false,
    warm: "mercury",
  },
  "mercury-warm": {
    key: "mercury-warm",
    gas: "Argon-mercury",
    glass: "warm white phosphor",
    lit: "#ffcf8f",
    core: "#fff6e8",
    cold: "#f4f1ea",
    coat: true,
    warm: "mercury",
  },
  "mercury-canary": {
    key: "mercury-canary",
    gas: "Argon-mercury",
    glass: "canary",
    lit: "#93e05c",
    core: "#efffdf",
    cold: "#e2e8b8",
    coat: false,
    warm: "mercury",
  },
};

/** The status chooses the gas and the glass. */
export function fillFor(status: string): Fill {
  switch (status) {
    case "maintained":
      return FILLS["mercury-clear"];
    case "wip":
      return FILLS["mercury-warm"];
    case "archived":
      return FILLS["mercury-canary"];
    default:
      return FILLS["neon-clear"];
  }
}

/** The tools choose the tube: 10 mm for a few, 12 for more, 15 for many. */
export function diameterFor(stack: number): 10 | 12 | 15 {
  if (stack >= 5) return 15;
  if (stack >= 3) return 12;
  return 10;
}

/** Millimetres to the x-height: the pattern is drawn full size. */
export const X_HEIGHT_MM = 64;
/** Baseline to baseline, in x-heights, when a legend takes two lines. */
const LEADING = 2.5;
/** Characters a line may hold before the legend breaks or is a monogram. */
const MAX_LINE = 12;
/** Pen gaps under this (x-heights) are one run of glass, not a back-bend. */
const JOIN = 0.06;

/** A length of tube: lit, or painted out (blockout) where it runs behind. */
export type Run = { lit: boolean; points: Pt[] };

/**
 * One unit: a single continuous tube between two electrodes, its runs end
 * to end. A legend line is a unit; a featured sign adds an underline swash
 * in a second gas.
 */
export type Unit = {
  role: "legend" | "swash";
  fill: Fill;
  runs: Run[];
};

export type SignStats = {
  /** Glass in the sign, millimetres, lit and painted out. */
  tube: number;
  lit: number;
  /** Sharp bends (crossfire), curves (ribbon), back-bends (painted). */
  crossfire: number;
  ribbon: number;
  backBends: number;
  electrodes: number;
};

export type Sign = {
  index: number;
  slug: string;
  name: string;
  status: string;
  featured: boolean;
  /** The words bent, a line each. */
  legend: string[];
  monogram: boolean;
  fill: Fill;
  diameter: 10 | 12 | 15;
  /** The tube's radius in x-heights. */
  radius: number;
  units: Unit[];
  /** The sign's extent in x-heights, the tube's thickness included. */
  box: { x0: number; y0: number; x1: number; y1: number };
  stats: SignStats;
};

/**
 * Letters the single-line alphabet spells out rather than drops: a
 * bender asked for an ampersand bends "and", and a ß is bent "ss".
 */
const SPELLED: Readonly<Record<string, string>> = {
  "&": " and ",
  "@": " at ",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ı: "i",
  "\u2010": "-",
  "\u2011": "-",
  "\u2012": "-",
  "\u2013": "-",
  "\u2014": "-",
  "\u2212": "-",
  "\u2026": ".",
};

/**
 * What the alphabet can bend of a name: lowercased (the alphabet is a
 * single-line lowercase), accents taken off their letters, a few signs
 * spelled out, separators as spaces; anything else (an apostrophe, an
 * emoji, a script the alphabet has no letters for) is left out.
 */
export function clean(text: string): string {
  const plain = text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}+/gu, "");
  return [...plain]
    .map((ch) => SPELLED[ch] ?? ch)
    .join("")
    .replace(/[()[\]{}<>_/\\|,:;"\u00b7\u2022]+/g, " ")
    .split("")
    .filter((ch) => ch === " " || bendable(ch))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The words a sign carries: the name in one line, or two; a name too long
 * for two lines is bent as a monogram of its initials. A long word breaks
 * before a full stop ("example" / ".com") or after a hyphen.
 */
export function legendOf(
  name: string,
  slug: string
): { lines: string[]; monogram: boolean } {
  const text = clean(name) || clean(slug.replace(/-/g, " ")) || "sign";
  const words: string[] = [];
  for (const word of text.split(" ")) {
    if (word.length <= MAX_LINE || !/[.-]/.test(word)) {
      words.push(word);
      continue;
    }
    const parts = word.split(/(?=\.)|(?<=-)/);
    words.push(...parts);
  }
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    // The pieces of a broken word join again without a space where they fit.
    const glued =
      last !== undefined && (word.startsWith(".") || last.endsWith("-"));
    const room = last === undefined ? -1 : MAX_LINE - last.length;
    if (glued && word.length <= room) {
      lines[lines.length - 1] = `${last}${word}`;
    } else if (!glued && last !== undefined && word.length + 1 <= room) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  if (lines.length <= 2 && lines.every((l) => l.length <= MAX_LINE)) {
    return { lines, monogram: false };
  }
  const initials = text
    .split(" ")
    .map((w) => w.replace(/[^a-z0-9]/g, "").charAt(0))
    .filter(Boolean)
    .slice(0, 3)
    .join("");
  return { lines: [initials || "s"], monogram: true };
}

/** How wide a line is bent, in x-heights. */
export function lineWidth(line: string, track = TRACK): number {
  let w = 0;
  let prev = false;
  for (const ch of line) {
    if (ch === " ") {
      w += SPACE;
      prev = false;
      continue;
    }
    const g = GLYPHS[ch];
    if (!g) continue;
    if (prev) w += track;
    w += g.w;
    prev = true;
  }
  return w;
}

type Piece = { points: Pt[]; curves: number; corners: number };

/** The strokes of a line, set from x0 on the baseline y. */
function strokesOf(
  line: string,
  x0: number,
  y: number,
  track: number
): Piece[] {
  const out: Piece[] = [];
  let x = x0;
  let prev = false;
  for (const ch of line) {
    if (ch === " ") {
      x += SPACE;
      prev = false;
      continue;
    }
    const g = GLYPHS[ch];
    if (!g) continue;
    if (prev) x += track;
    for (const s of g.strokes) out.push(sample(s, x, y));
    x += g.w;
    prev = true;
  }
  return out;
}

/**
 * Strokes into one tube: each stroke is taken from whichever end is nearer
 * the last, a gap is a back-bend (painted out), and strokes that meet are
 * one run. Sharp corners are rounded at the bend radius.
 */
function bend(
  pieces: readonly Piece[],
  bendRadius: number
): { runs: Run[]; curves: number; corners: number; back: number } {
  const raw: Run[] = [];
  let pen: Pt | null = null;
  let curves = 0;
  let corners = 0;
  let back = 0;
  for (const piece of pieces) {
    let points = piece.points;
    const head = points[0];
    const tail = points[points.length - 1];
    if (!head || !tail) continue;
    curves += piece.curves;
    if (pen && dist(pen, tail) < dist(pen, head) - 1e-6) {
      points = [...points].reverse();
    }
    const start = points[0];
    if (!start) continue;
    const last = raw[raw.length - 1];
    if (pen && last?.lit && dist(pen, start) < JOIN) {
      last.points.push(...points.slice(1));
    } else {
      if (pen) {
        raw.push({ lit: false, points: [pen, { ...start }] });
        back++;
      }
      raw.push({ lit: true, points: [...points] });
    }
    pen = points[points.length - 1] ?? pen;
  }
  for (const run of raw) if (run.lit) corners += sharpTurns(run.points);
  const runs = raw.map((run) =>
    run.lit ? { lit: true, points: roundCorners(run.points, bendRadius) } : run
  );
  return { runs, curves, corners, back };
}

/** The underline swash of a featured sign: a curl, then a long easy wave. */
function swash(x0: number, x1: number, y: number): Piece {
  const points: Pt[] = [];
  const r = 0.2;
  const cx = x0 + r;
  for (let a = 270; a >= -60; a -= 10) {
    const t = (a * Math.PI) / 180;
    points.push(pt(cx + Math.cos(t) * r, y + r + Math.sin(t) * r));
  }
  const from = points[points.length - 1] ?? pt(x0, y);
  const span = x1 - from.x;
  const steps = Math.max(8, Math.ceil(span / 0.08));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const lift = Math.sin(t * Math.PI * 2) * 0.14 * (1 - t * 0.6);
    points.push(pt(from.x + span * t, from.y + (y - from.y) * t + lift));
  }
  return { points, curves: 3, corners: 0 };
}

/** The sign for one project, wholly from its source and place. */
export function signFor(source: SignSource, index: number): Sign {
  const { lines, monogram } = legendOf(source.name, source.slug);
  const fill = fillFor(source.status);
  const diameter = diameterFor(source.stack);
  const radius = diameter / 2 / X_HEIGHT_MM;
  const bendRadius = Math.max(radius * 2.2, 0.08);
  // A fatter tube needs more air between letters, or the glass would touch.
  const track = TRACK + radius * 2;
  // A monogram is bent larger: it stands for the whole name.
  const scale = monogram ? 1.5 : 1;
  const units: Unit[] = [];
  let curves = 0;
  let corners = 0;
  let back = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  lines.forEach((line, i) => {
    const w = lineWidth(line, track);
    const y = -i * LEADING;
    const pieces = strokesOf(line, -w / 2, y, track).map((p) => ({
      ...p,
      points: p.points.map((q) => pt(q.x * scale, q.y * scale)),
    }));
    minX = Math.min(minX, (-w / 2) * scale);
    maxX = Math.max(maxX, (w / 2) * scale);
    const made = bend(pieces, bendRadius);
    curves += made.curves;
    corners += made.corners;
    back += made.back;
    units.push({ role: "legend", fill, runs: made.runs });
  });
  if (source.featured) {
    const base = -(lines.length - 1) * LEADING * scale - 0.95;
    const made = bend([swash(minX - 0.15, maxX + 0.25, base)], bendRadius);
    curves += made.curves;
    units.push({
      role: "swash",
      fill: fill.warm === "neon" ? FILLS["mercury-clear"] : FILLS["neon-clear"],
      runs: made.runs,
    });
  }
  let lit = 0;
  let all = 0;
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const unit of units) {
    for (const run of unit.runs) {
      const l = lengthOf(run.points);
      all += l;
      if (run.lit) lit += l;
      for (const p of run.points) {
        box.x0 = Math.min(box.x0, p.x - radius);
        box.y0 = Math.min(box.y0, p.y - radius);
        box.x1 = Math.max(box.x1, p.x + radius);
        box.y1 = Math.max(box.y1, p.y + radius);
      }
    }
  }
  // Each electrode's lead: down from the face and into its housing.
  const leads = units.length * 2 * 40;
  return {
    index,
    slug: source.slug,
    name: source.name,
    status: source.status,
    featured: source.featured,
    legend: lines,
    monogram,
    fill,
    diameter,
    radius,
    units,
    box,
    stats: {
      tube: Math.round(all * X_HEIGHT_MM + leads),
      lit: Math.round(lit * X_HEIGHT_MM),
      crossfire: corners,
      ribbon: curves,
      backBends: back * 2,
      electrodes: units.length * 2,
    },
  };
}

export const signsFor = (sources: readonly SignSource[]): Sign[] =>
  sources.map((s, i) => signFor(s, i));

/** The first and last point of a unit: where its electrodes are welded. */
export function endsOf(unit: Unit): { start: Pt; end: Pt } | null {
  const first = unit.runs[0]?.points[0];
  const lastRun = unit.runs[unit.runs.length - 1];
  const last = lastRun?.points[lastRun.points.length - 1];
  return first && last ? { start: first, end: last } : null;
}

/* ---- words for the page ---- */

export const signNo = (index: number) => String(index + 1).padStart(2, "0");

/** "Neon in clear glass", "Argon-mercury, warm white phosphor". */
export function fillName(fill: Fill): string {
  if (fill.coat) return `${fill.gas}, ${fill.glass}`;
  return `${fill.gas} in ${fill.glass} glass`;
}

/** The colour a lit tube reads as, for a label. */
export function lightName(fill: Fill): string {
  switch (fill.key) {
    case "neon-clear":
      return "red-orange";
    case "mercury-clear":
      return "blue";
    case "mercury-warm":
      return "warm white";
    default:
      return "green";
  }
}

/** Millimetres as metres to one place: "2.4 m". */
export const metres = (mm: number) => `${(mm / 1000).toFixed(1)} m`;

/** The work order's line: "12 mm tube, 2.4 m, 11 bends, 6 back-bends". */
export function specLine(sign: Sign): string {
  const { stats } = sign;
  const bends = stats.crossfire + stats.ribbon;
  return `${sign.diameter} mm, ${metres(stats.tube)}, ${bends} ${bends === 1 ? "bend" : "bends"}, ${stats.backBends} painted`;
}

const COUNT = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];
const say = (n: number, one: string, many = `${one}s`) =>
  `${COUNT[n] ?? String(n)} ${n === 1 ? one : many}`;

/** The gloss on each gas and glass, for the work order. */
export const FILL_GLOSS: Readonly<Record<Fill["key"], string>> = {
  "neon-clear":
    "Neon in clear glass strikes at once and burns red-orange: the oldest colour in the trade.",
  "mercury-clear":
    "Argon with a drop of mercury strikes dim and lilac, then comes up blue as the mercury vaporises.",
  "mercury-warm":
    "The same argon and mercury behind a warm white phosphor coat: milky glass by day, an even warm light by night.",
  "mercury-canary":
    "Argon and mercury in canary glass: the glass is pale yellow cold, and its blue light comes through green.",
};

/** The bender's note on a job: how it was bent, pumped and filled. */
export function benderNote(sign: Sign): string {
  const { stats } = sign;
  const units = sign.units.length;
  const legend = sign.monogram
    ? `a monogram, ${sign.legend.join("")}`
    : sign.legend.length > 1
      ? "two lines"
      : "one line";
  return [
    `Bent as ${legend}, in ${say(units, "unit")} of ${sign.diameter} mm tube, ${metres(stats.tube)} of glass in all.`,
    `${capitalise(say(stats.ribbon, "curve"))} over the ribbon burner and ${say(stats.crossfire, "sharp bend")} on the crossfire;`,
    `${say(stats.backBends / 2, "run")} dropped behind the face and painted out.`,
    `Each unit pumped down, bombarded and filled with ${sign.fill.gas === "Neon" ? "neon" : "argon and a drop of mercury"}.`,
  ].join(" ");
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

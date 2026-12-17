import { hashString } from "./hash";

/** What an event is read from: one project, as the catalogue lists it. */
export type EventSource = {
  slug: string;
  name: string;
  status: string;
  year: number | null;
  /** How many technologies the project names. */
  stack: number;
  featured: boolean;
};

/**
 * How the tracks of an event carry their energy, read from the project's
 * status: fast and stiff while it is active, one particle stopping short
 * while it is still being made, broad curves while it is kept, and tight
 * spirals once it is archived and its energy is spent.
 */
export type Regime = "fast" | "stopping" | "steady" | "spent";

export type ChamberEvent = {
  index: number;
  slug: string;
  name: string;
  status: string;
  year: number | null;
  featured: boolean;
  regime: Regime;
  /** Charged tracks out of the vertex: always even, as charge is kept. */
  prongs: number;
  /** A featured project also throws a neutral that decays in flight: a V. */
  vee: boolean;
  /** Seeds every angle, momentum and charge, so an event never changes. */
  seed: number;
};

const REGIME_BY_STATUS: Record<string, Regime> = {
  active: "fast",
  wip: "stopping",
  maintained: "steady",
  archived: "spent",
};

export const STATUS_NAME: Record<string, string> = {
  active: "Active",
  wip: "In progress",
  maintained: "Maintained",
  archived: "Archived",
};

export const REGIME_NAME: Record<Regime, string> = {
  fast: "fast, stiff tracks",
  stopping: "one track stopping",
  steady: "broad curves",
  spent: "spiralling down",
};

export const regimeOf = (status: string): Regime =>
  REGIME_BY_STATUS[status] ?? "steady";

/** Years outside the plausible range read as undated. */
export function plausibleYear(year: number | null): number | null {
  if (year === null || !Number.isFinite(year)) return null;
  const y = Math.round(year);
  return y >= 1950 && y <= 2200 ? y : null;
}

/**
 * Prongs from the stack: one pair for every three tools, two at least and
 * six at most. A charged beam on a proton target always leaves an even
 * number of charged tracks.
 */
export function prongsOf(stack: number): number {
  const n = Number.isFinite(stack) ? Math.max(0, Math.floor(stack)) : 0;
  return Math.min(6, Math.max(2, 2 * Math.ceil(n / 3)));
}

export function chamberEvents(sources: readonly EventSource[]): ChamberEvent[] {
  return sources.map((s, index) => ({
    index,
    slug: s.slug,
    name: s.name,
    status: s.status,
    year: plausibleYear(s.year),
    featured: s.featured,
    regime: regimeOf(s.status),
    prongs: prongsOf(s.stack),
    vee: s.featured,
    seed: hashString(`${index}:${s.slug}`),
  }));
}

const WORDS = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
];

/** The scanner's topology: "4-prong", "6-prong + V". */
export const topology = (e: Pick<ChamberEvent, "prongs" | "vee">) =>
  `${e.prongs}-prong${e.vee ? " + V" : ""}`;

/** The topology in words: "Four prongs and a V". */
export function topologyInWords(e: Pick<ChamberEvent, "prongs" | "vee">) {
  const n = WORDS[e.prongs] ?? String(e.prongs);
  const words = `${n.charAt(0).toUpperCase()}${n.slice(1)} prongs`;
  return e.vee ? `${words} and a V` : words;
}

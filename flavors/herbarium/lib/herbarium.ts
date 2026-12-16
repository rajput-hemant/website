import type { Project } from "@/lib/data/types";

import {
  encodeGrowth,
  growthParams,
  type GrowthParams,
  type Phenology,
} from "./specimen/grow";
import { hashString } from "./specimen/random";

/**
 * The herbarium's vocabulary, all of it counted from the data: each project
 * is a specimen with an accession number, a plate (Tab.) in catalogue
 * order, a binomial that describes the plant it actually grew, and a
 * phenology that is its status. Nothing here is typed in by hand.
 */

export type PhenologyWords = {
  /** What the sheet says: "In flower". */
  word: string;
  /** What it means, plainly, for screen readers and the legend. */
  meaning: string;
};

export const phenologyWords: Record<Phenology, PhenologyWords> = {
  flowering: { word: "In flower", meaning: "Active" },
  leafing: { word: "In leaf", meaning: "Maintained" },
  seedling: { word: "Seedling", meaning: "In progress" },
  seeding: { word: "In seed", meaning: "Archived" },
};

/** The order the legend lists them in: from shipping to set aside. */
export const PHENOLOGY_ORDER: readonly Phenology[] = [
  "flowering",
  "leafing",
  "seedling",
  "seeding",
];

export const pad = (n: number, width: number) =>
  String(Math.max(0, n)).padStart(width, "0");

/** "HR 00003": the herbarium's initials and the specimen's catalogue number. */
export const accession = (initials: string, n: number) =>
  `${initials} ${pad(n, 5)}`;

/** "H.R.": the authority after a binomial, as botanists abbreviate it. */
export const authority = (initials: string) =>
  [...initials].map((letter) => `${letter}.`).join("");

/** The genus: the project's first word, letters only. */
export function genusOf(name: string): string {
  const word = name.split(/\s+/)[0]?.replace(/[^\p{L}\p{N}]/gu, "") ?? "";
  const clean = word || "Incerta";
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

/** The epithet describes what grew: its habit, or for an erect plant its leaf. */
export function epithetOf(params: GrowthParams): string {
  if (params.phenology === "seedling") return "nascens";
  if (params.habit === "rosette") return "rosulata";
  if (params.habit === "opposite") return "oppositifolia";
  return params.leaf === "lanceolate"
    ? "lanceolata"
    : params.leaf === "ovate"
      ? "ovata"
      : "elliptica";
}

/** Plainly, what the epithet says about the plant. */
export function epithetMeaning(epithet: string): string {
  switch (epithet) {
    case "nascens":
      return "still sprouting";
    case "rosulata":
      return "leaves in a basal rosette";
    case "oppositifolia":
      return "leaves in opposite pairs";
    case "lanceolata":
      return "narrow, lance-shaped leaves";
    case "ovata":
      return "egg-shaped leaves";
    default:
      return "elliptic leaves";
  }
}

/** "Flora of Mathura": the town from the profile's location. */
export const floraOf = (location: string) =>
  `Flora of ${location.split(",")[0]?.trim() || location}`;

export const seasons = (n: number) => `${n} ${n === 1 ? "season" : "seasons"}`;

export type SpecimenEntry = {
  project: Project;
  /** Catalogue number, from 1. */
  n: number;
  accession: string;
  genus: string;
  epithet: string;
  params: GrowthParams;
  /** The slot's `data-scene-board`: growth parameters, decoded by the scene and the plate alike. */
  board: string;
};

/**
 * Every project as a specimen, in catalogue order. `thisYear` is read once
 * on the server, so the browser never recomputes ages from its own clock.
 */
export function catalogue(
  projects: readonly Project[],
  initials: string,
  thisYear: number
): SpecimenEntry[] {
  return projects.map((project, i) => {
    const params = growthParams(project, thisYear);
    return {
      project,
      n: i + 1,
      accession: accession(initials, i + 1),
      genus: genusOf(project.name),
      epithet: epithetOf(params),
      params,
      board: encodeGrowth(params),
    };
  });
}

/** The phenologies present, in legend order. */
export const phenologiesIn = (entries: readonly SpecimenEntry[]) =>
  PHENOLOGY_ORDER.filter((p) => entries.some((e) => e.params.phenology === p));

/**
 * A decorative barcode for an accession: bar widths (1 to 3 units, bars and
 * gaps alternating), stable per accession. The number itself is printed as
 * text beside it.
 */
export function barcode(code: string, bars = 28): number[] {
  let h = hashString(code);
  const widths: number[] = [];
  for (let i = 0; i < bars * 2; i++) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
    widths.push(1 + (h % 3));
  }
  return widths;
}

/** The current year, read once where a page renders. */
export const yearNow = () => new Date().getFullYear();

/** What a specimen sheet prints: plain data, so a client sheet can take it as a prop. */
export type SheetData = {
  slug: string;
  name: string;
  tagline: string;
  n: number;
  accession: string;
  genus: string;
  epithet: string;
  phenology: Phenology;
  /** Seasons of growth: years since the project's year, counted inclusively. */
  age: number;
  year: number | null;
  stack: number;
  board: string;
};

export const sheetOf = (entry: SpecimenEntry): SheetData => ({
  slug: entry.project.slug,
  name: entry.project.name,
  tagline: entry.project.tagline,
  n: entry.n,
  accession: entry.accession,
  genus: entry.genus,
  epithet: entry.epithet,
  phenology: entry.params.phenology,
  age: entry.params.age,
  year: entry.project.year,
  stack: entry.project.stack.length,
  board: entry.board,
});

/** Roman plate numbers, as a flora numbers its plates: Tab. XIV. */
export function roman(n: number): string {
  const table: [number, string][] = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rest = Math.max(0, Math.floor(n));
  let out = "";
  for (const [value, numeral] of table) {
    while (rest >= value) {
      out += numeral;
      rest -= value;
    }
  }
  return out;
}

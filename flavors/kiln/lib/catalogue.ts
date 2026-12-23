import type { Experience, Project } from "@/lib/data/types";
import { formatTenure, monthIndex } from "@/lib/format";

import {
  encodeVessel,
  familyNames,
  readSource,
  seasons,
  vesselParams,
  type Status,
  type VesselInput,
  type VesselParams,
} from "./vessel/form";
import { clays, finishes, glazes, type Finish } from "./vessel/glaze";
import { throwSection } from "./vessel/profile";

/**
 * The studio catalogue, counted from the data. Every number a caption
 * prints (height, diameter, capacity, recipe parts, firing) comes from the
 * generator or the project, never typed in (docs/flavors/kiln.md).
 */

export const pad2 = (n: number) =>
  String(Math.max(0, Math.trunc(n))).padStart(2, "0");

/** "No. 03". */
export const catalogueNo = (n: number) => `No. ${pad2(n)}`;

export type RecipeLine = { material: string; parts: number };

/**
 * The stack as a glaze recipe: each material in parts per hundred, the
 * first weighing most, rounded so the parts always add to 100 (largest
 * remainder). Blank and repeated entries are dropped.
 */
export function recipe(stack: unknown): RecipeLine[] {
  if (!Array.isArray(stack)) return [];
  const seen = new Set<string>();
  const materials: string[] = [];
  for (const item of stack) {
    if (typeof item !== "string") continue;
    const word = item.trim();
    const key = word.toLowerCase();
    if (!word || seen.has(key)) continue;
    seen.add(key);
    materials.push(word);
  }
  if (materials.length === 0) return [];
  const weights = materials.map((_, i) => 1 / (i + 1.6));
  const total = weights.reduce((a, b) => a + b, 0);
  const exact = weights.map((w) => (w / total) * 100);
  const parts = exact.map(Math.floor);
  let left = 100 - parts.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, i) => ({ i, rest: v - Math.floor(v) }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    parts[i] = (parts[i] ?? 0) + 1;
    left--;
  }
  return materials.map((material, i) => ({ material, parts: parts[i] ?? 0 }));
}

export type Piece = {
  n: number;
  slug: string;
  name: string;
  tagline: string;
  featured: boolean;
  status: Status;
  year: number | null;
  /** `data-scene-board`: what the scene throws. */
  board: string;
  input: VesselInput;
  params: VesselParams;
  form: string;
  clay: string;
  glaze: string;
  glazeNote: string;
  finish: Finish;
  /** "In the kiln", "Fired, in use"... */
  state: string;
  firing: string;
  cone: string;
  atmosphere: string;
  /** Overall height, widest diameter and rim, in whole mm. */
  height: number;
  diameter: number;
  rim: number;
  /** To the brim, rounded to 10 ml. */
  capacity: number;
  seasons: number;
  recipe: RecipeLine[];
};

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One project as a catalogue piece, thrown against the year `now`. */
export function piece(project: Project, n: number, now: number): Piece {
  const input = readSource(project, now);
  const params = vesselParams(input);
  const section = throwSection(params);
  const glaze = glazes[params.glaze];
  const finish = finishes[params.finish];
  return {
    n,
    slug: project.slug,
    name: project.name,
    tagline: project.tagline,
    featured: project.featured,
    status: input.status,
    year: input.year,
    board: encodeVessel(input),
    input,
    params,
    form: familyNames[params.family],
    clay: clays[params.clay].name,
    glaze: glaze.name,
    glazeNote: glaze.note,
    finish: params.finish,
    state: finish.word,
    firing: finish.firing,
    cone: params.cone,
    atmosphere: capital(glaze.atmosphere),
    height: Math.round(section.height),
    diameter: Math.round(section.radius * 2),
    rim: Math.round(section.rim * 2),
    capacity: Math.max(10, Math.round(section.capacity / 10) * 10),
    seasons: seasons(input),
    recipe: recipe(project.stack),
  };
}

/** The year a catalogue with no dated piece is counted against. */
export const CATALOGUE_YEAR = 2026;

/**
 * The year the catalogue is counted against: its latest dated piece, so a
 * pot's seasons (and so its height) come from the content alone and never
 * from the day the site was built. With no dated piece, CATALOGUE_YEAR.
 */
export function catalogueYear(projects: readonly Pick<Project, "year">[]) {
  let latest = Number.NEGATIVE_INFINITY;
  for (const p of projects)
    if (typeof p.year === "number" && Number.isFinite(p.year))
      latest = Math.max(latest, Math.trunc(p.year));
  return Number.isFinite(latest) ? latest : CATALOGUE_YEAR;
}

/** The whole catalogue, numbered from 1 in the order given. */
export const catalogue = (projects: readonly Project[], now: number) =>
  projects.map((project, i) => piece(project, i + 1, now));

/** "Thrown 2023" or "Undated". */
export const thrown = (p: Piece) =>
  p.year === null ? "Undated" : `Thrown ${p.year}`;

/** "H 248 mm, Ø 132 mm". */
export const dimensions = (p: Piece) => `H ${p.height} mm, Ø ${p.diameter} mm`;

/** The finishes in the order the legend shows them. */
export const FINISH_ORDER: readonly Finish[] = [
  "gloss",
  "satin",
  "raw",
  "crackle",
];

/** Finishes present in a catalogue, in legend order. */
export const finishesIn = (pieces: readonly Piece[]) =>
  FINISH_ORDER.filter((f) => pieces.some((p) => p.finish === f));

export type Firing = {
  role: Experience;
  /** Firing number, oldest 01. */
  n: number;
  current: boolean;
  tenure: string;
  start: number;
  end: number;
};

/** Roles as the kiln log: newest first, numbered from the oldest. */
export function kilnLog(roles: readonly Experience[], today: Date): Firing[] {
  const sorted = [...roles].sort((a, b) =>
    b.startDate.localeCompare(a.startDate)
  );
  const now = monthIndex(today);
  return sorted.map((role, i) => ({
    role,
    n: sorted.length - i,
    current: !role.endDate,
    tenure: formatTenure(role.startDate, role.endDate ?? today),
    start: monthIndex(role.startDate),
    end: role.endDate ? monthIndex(role.endDate) : now,
  }));
}

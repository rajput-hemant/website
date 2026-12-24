import type { LabExperiment, LabStatus } from "@/content/lab";
import type { ProjectStatus } from "@/lib/data/types";

import { phenologyWords } from "./herbarium";
import { encodeGrowth, growthParams } from "./specimen/grow";

/**
 * The glasshouse's cuttings as plants: each lab experiment grown by the
 * same generator as the collection, from its own data, so a cutting is as
 * honest as a sheet. Its slug seeds the habit and leaf, its year the age,
 * its tags the nodes on the stem, and its status the phenology (live in
 * flower, in progress a seedling, archived in seed).
 */
const growthOf: Record<LabStatus, ProjectStatus> = {
  live: "active",
  "in-progress": "wip",
  archived: "archived",
};

export type Cutting = {
  slug: string;
  title: string;
  year: number;
  tags: readonly string[];
  status: LabStatus;
  /** The growth board, for `plateOfBoard`. */
  board: string;
  /** What the plant shows of its status: "In flower". */
  condition: string;
};

export function cuttingOf(
  experiment: LabExperiment,
  thisYear: number
): Cutting {
  const params = growthParams(
    {
      slug: experiment.slug,
      year: experiment.year,
      stack: experiment.tags,
      status: growthOf[experiment.status],
    },
    thisYear
  );
  return {
    slug: experiment.slug,
    title: experiment.title,
    year: experiment.year,
    tags: experiment.tags,
    status: experiment.status,
    board: encodeGrowth(params),
    condition: phenologyWords[params.phenology].word,
  };
}

/** "2026" or "2024 to 2026": the years the cuttings were taken. */
export function seasonsOf(cuttings: readonly Pick<Cutting, "year">[]): string {
  const years = cuttings.map((c) => c.year).filter(Number.isFinite);
  if (years.length === 0) return "";
  const first = Math.min(...years);
  const last = Math.max(...years);
  return first === last ? String(first) : `${first} to ${last}`;
}

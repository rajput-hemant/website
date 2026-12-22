import type { SpecimenEntry } from "./herbarium";
import { buildKey, type Couplet } from "./key";

/** The key over the catalogue, from each specimen's own data. */
export function keyOf(entries: readonly SpecimenEntry[]): Couplet[] {
  return buildKey(
    entries.map((entry) => ({
      slug: entry.project.slug,
      name: entry.project.name,
      phenology: entry.params.phenology,
      year: entry.project.year,
      stack: entry.project.stack,
      live: Boolean(entry.project.live),
    }))
  );
}

/** How deep each couplet is printed: one step in per couplet above it. */
export function depthOf(couplets: readonly Couplet[], n: number): number {
  let depth = 0;
  let from = couplets[n - 1]?.from ?? null;
  while (from !== null && depth < couplets.length) {
    depth += 1;
    from = couplets[from - 1]?.from ?? null;
  }
  return depth;
}

/**
 * The projects index as a drawdown matrix (docs/flavors/jacquard.md): rows are
 * projects, columns are technologies, a filled square where one uses the
 * other. Pure, so the server renders the first order and the page script
 * re-sorts without a second source of truth.
 */
export type MatrixRow = {
  slug: string;
  name: string;
  /** Accession order (oldest first), the book's own order. */
  order: number;
  /** End indices this project raises, ascending. */
  ends: number[];
};

export type MatrixSort =
  | { by: "accession" }
  | { by: "ends" }
  | { by: "name" }
  /** Projects using this end first, then the rest; each part in accession order. */
  | { by: "end"; end: number };

export function sortRows(
  rows: readonly MatrixRow[],
  sort: MatrixSort
): MatrixRow[] {
  const base = [...rows].sort((a, b) => a.order - b.order);
  switch (sort.by) {
    case "accession":
      return base;
    case "ends":
      return base.sort((a, b) => b.ends.length - a.ends.length);
    case "name":
      return base.sort((a, b) =>
        a.name.localeCompare(b.name, "en", { sensitivity: "base" })
      );
    case "end": {
      const uses = (row: MatrixRow) => (row.ends.includes(sort.end) ? 0 : 1);
      return base.sort((a, b) => uses(a) - uses(b));
    }
  }
}

/** How many rows raise each end, for the column totals. */
export function endTotals(rows: readonly MatrixRow[], ends: number): number[] {
  const totals = Array.from({ length: ends }, () => 0);
  for (const row of rows)
    for (const e of row.ends) if (e < ends) totals[e] = (totals[e] ?? 0) + 1;
  return totals;
}

/**
 * Which edges of a sideways scroller still hide content, for its fades:
 * `start` when it has been scrolled, `end` when more lies to the right.
 */
export function hiddenEdges(
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number
): "none" | "start" | "end" | "both" {
  const start = scrollLeft > 1;
  const end = scrollLeft + clientWidth < scrollWidth - 1;
  return start && end ? "both" : start ? "start" : end ? "end" : "none";
}

/** One interlacement of the drawdown, named: the project's pick over an end. */
export function crossingText(project: string, tech: string, kind: string) {
  return `${project} over ${tech}: one ${kind.toLowerCase()} end raised in its pick.`;
}

/**
 * The projects as a schematic network: each technology that two or more
 * projects share is a line, each project is a station, and a project on
 * several lines is an interchange. Technologies with exactly the same
 * stations run as one line named after the first of them. A project that
 * shares nothing gets a short line of its own, named after its first
 * technology. Pure, so the map, the station cards and the tests all read the
 * same layout.
 *
 * Columns are ordered so that every line's stations sit side by side where
 * the sets allow it (nested sets always do), and lines share a row when their
 * runs leave at least one empty column between them.
 */
import { LINE_COLOURS } from "@/flavors/timetable/lib/network";

export type NetworkProject = {
  slug: string;
  name: string;
  stack: readonly string[];
};

export type ProjectLine = {
  id: string;
  /** The line's name: its first technology. */
  name: string;
  /** Every technology this line stands for, name first. */
  techs: string[];
  /** Line colour slot, 1 to LINE_COLOURS. */
  colour: number;
  row: number;
  /** First and last column it runs through, inclusive. */
  from: number;
  to: number;
  /** Slugs of the stations it calls at, left to right. */
  stations: string[];
};

export type ProjectStation = {
  slug: string;
  name: string;
  col: number;
  /** The rows of the lines that call here, top to bottom. */
  rows: number[];
  /** Ids of the lines that call here, in row order. */
  lines: string[];
  interchange: boolean;
};

export type ProjectNetwork = {
  cols: number;
  rows: number;
  lines: ProjectLine[];
  stations: ProjectStation[];
};

const lineId = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "line";

const FALLBACK_TECH = "Web";

/** Lays out `projects` (in catalog order) as a line network. */
export function buildProjectNetwork(
  projects: readonly NetworkProject[]
): ProjectNetwork {
  const order = new Map(projects.map((p, i) => [p.slug, i]));

  // Technology -> the projects that use it, in catalog order.
  const users = new Map<string, string[]>();
  const firstSeen = new Map<string, number>();
  let seen = 0;
  for (const project of projects) {
    for (const tech of new Set(project.stack)) {
      const list = users.get(tech) ?? [];
      list.push(project.slug);
      users.set(tech, list);
      if (!firstSeen.has(tech)) firstSeen.set(tech, seen++);
    }
  }

  // Shared technologies with the same stations become one line.
  const groups = new Map<string, { techs: string[]; slugs: string[] }>();
  for (const [tech, slugs] of users) {
    if (slugs.length < 2) continue;
    const key = slugs.join("\u0000");
    const group = groups.get(key) ?? { techs: [], slugs };
    group.techs.push(tech);
    groups.set(key, group);
  }
  const shared = [...groups.values()].sort(
    (a, b) =>
      b.slugs.length - a.slugs.length ||
      (firstSeen.get(a.techs[0] ?? "") ?? 0) -
        (firstSeen.get(b.techs[0] ?? "") ?? 0)
  );

  // Projects on no shared line get a line of their own.
  const onShared = new Set(shared.flatMap((group) => group.slugs));
  const own = projects
    .filter((project) => !onShared.has(project.slug))
    .map((project) => ({
      techs: [project.stack[0] ?? FALLBACK_TECH],
      slugs: [project.slug],
    }));

  // Columns: sort by membership of the shared lines, biggest line first,
  // which keeps nested sets contiguous; catalog order breaks ties.
  const key = (slug: string) => shared.map((g) => g.slugs.includes(slug));
  const columns = projects
    .map((project) => project.slug)
    .sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      for (let i = 0; i < ka.length; i++) {
        if (ka[i] !== kb[i]) return ka[i] ? -1 : 1;
      }
      return (order.get(a) ?? 0) - (order.get(b) ?? 0);
    });
  const colOf = new Map(columns.map((slug, col) => [slug, col]));

  // Rows: first fit, leaving an empty column between runs on one row.
  const rowRuns: { from: number; to: number; colour: number }[][] = [];
  let cycle = 0;
  const ids = new Set<string>();
  const lines: ProjectLine[] = [...shared, ...own].map((group) => {
    const cols = group.slugs.map((slug) => colOf.get(slug) ?? 0);
    const from = Math.min(...cols);
    const to = Math.max(...cols);
    let row = rowRuns.findIndex((runs) =>
      runs.every((run) => run.to < from - 1 || run.from > to + 1)
    );
    if (row < 0) {
      row = rowRuns.length;
      rowRuns.push([]);
    }
    // The next colour in turn, skipping any already on this row, so two
    // lines on one row never read as one.
    const taken = new Set((rowRuns[row] ?? []).map((run) => run.colour));
    let colour = (cycle % LINE_COLOURS) + 1;
    for (let n = 0; n < LINE_COLOURS && taken.has(colour); n++) {
      cycle++;
      colour = (cycle % LINE_COLOURS) + 1;
    }
    cycle++;
    rowRuns[row]?.push({ from, to, colour });
    const name = group.techs[0] ?? FALLBACK_TECH;
    let id = lineId(name);
    for (let n = 2; ids.has(id); n++) id = `${lineId(name)}-${n}`;
    ids.add(id);
    return {
      id,
      name,
      techs: group.techs,
      colour,
      row,
      from,
      to,
      stations: [...group.slugs].sort(
        (a, b) => (colOf.get(a) ?? 0) - (colOf.get(b) ?? 0)
      ),
    };
  });

  const stations: ProjectStation[] = columns.flatMap((slug, col) => {
    const project = projects.find((p) => p.slug === slug);
    if (!project) return [];
    const calling = lines
      .filter((line) => line.stations.includes(slug))
      .sort((a, b) => a.row - b.row);
    return [
      {
        slug,
        name: project.name,
        col,
        rows: calling.map((line) => line.row),
        lines: calling.map((line) => line.id),
        interchange: calling.length > 1,
      },
    ];
  });

  return { cols: columns.length, rows: rowRuns.length, lines, stations };
}

/** The technologies two projects share, in `a`'s order. */
export function sharedStack(
  a: readonly string[],
  b: readonly string[]
): string[] {
  const other = new Set(b);
  return a.filter((tech) => other.has(tech));
}

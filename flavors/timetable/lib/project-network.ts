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
/**
 * The project map's colour slots: the six line colours plus two more, so a
 * network of up to eight lines never repeats a colour.
 */
export const MAP_COLOURS = 8;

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
  /** Line colour slot, 1 to MAP_COLOURS. */
  colour: number;
  /** The roundel's letters: the initial, or two when initials clash. */
  code: string;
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
    // Every line its own colour while there are colours left; past that,
    // the next in turn that is not already on this row, so two lines on one
    // row never read as one.
    const taken = new Set((rowRuns[row] ?? []).map((run) => run.colour));
    let colour = (cycle % MAP_COLOURS) + 1;
    for (let n = 0; n < MAP_COLOURS && taken.has(colour); n++) {
      cycle++;
      colour = (cycle % MAP_COLOURS) + 1;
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
      code: "",
      row,
      from,
      to,
      stations: [...group.slugs].sort(
        (a, b) => (colOf.get(a) ?? 0) - (colOf.get(b) ?? 0)
      ),
    };
  });

  const codes = lineCodes(lines.map((line) => line.name));
  lines.forEach((line, i) => {
    line.code = codes[i] ?? "";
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

/** A name's word initials: "TypeScript" is "TS", "Three.js" is "TJ". */
function initials(name: string): string {
  const words = name
    .replace(/([a-z])([A-Z])/gu, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const first = words[0] ?? "";
  const letters =
    words.length > 1
      ? `${first.charAt(0)}${words[1]?.charAt(0) ?? ""}`
      : first.slice(0, 2);
  return letters.toUpperCase();
}

/**
 * Each line's roundel letters: its initial, or, where two lines would share
 * an initial, two letters from their words, so no two roundels read alike.
 */
export function lineCodes(names: readonly string[]): string[] {
  const first = names.map((name) => name.trim().charAt(0).toUpperCase());
  const count = new Map<string, number>();
  for (const letter of first) count.set(letter, (count.get(letter) ?? 0) + 1);
  const codes = names.map((name, i) => {
    const letter = first[i] ?? "";
    return (count.get(letter) ?? 0) > 1 ? initials(name.trim()) : letter;
  });
  // Two-letter codes can still clash ("Tauri", "Tailwind"): number the rest.
  const used = new Map<string, number>();
  return codes.map((code) => {
    const n = (used.get(code) ?? 0) + 1;
    used.set(code, n);
    return n > 1 ? `${code.charAt(0)}${n}` : code;
  });
}

/** The technologies two projects share, in `a`'s order. */
export function sharedStack(
  a: readonly string[],
  b: readonly string[]
): string[] {
  const other = new Set(b);
  return a.filter((tech) => other.has(tech));
}

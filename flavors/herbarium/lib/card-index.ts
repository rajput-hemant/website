/**
 * The card index on the fair copy (/resume): every line of the vitae filed
 * on its own card, as a herbarium indexes its holdings, in the vitae's own
 * order (stations, specimens, the kit, schooling). Each section's cards
 * carry their tab at one place along the top, so the sections show as
 * steps along the drawer, and each card says where its line is in the
 * vitae. Nothing is typed in: every card is a line the vitae prints.
 */

export type CardKind = "station" | "specimen" | "kit" | "schooling";

export type IndexCard = {
  /** The vitae line it files, as an anchor id (`cv-<kind>-<id>`). */
  anchor: string;
  kind: CardKind;
  title: string;
  line: string;
  meta: string;
};

export const SECTION_OF: Record<CardKind, string> = {
  station: "Stations",
  specimen: "Specimens",
  kit: "Collecting kit",
  schooling: "Schooling",
};

/** The same, short enough to print on a card's tab. */
export const TAB_LABEL: Record<CardKind, string> = {
  ...SECTION_OF,
  kit: "Kit",
};

/** Where along the top a section's tabs sit, 0 (left) to 3 (right). */
export const TAB_OF: Record<CardKind, number> = {
  station: 0,
  specimen: 1,
  kit: 2,
  schooling: 3,
};

export const anchorOf = (kind: CardKind, id: string) => `cv-${kind}-${id}`;

type Range = { start: string; end: string };

export function indexCards({
  experience,
  projects,
  skills,
  education,
}: {
  experience: readonly {
    id: string;
    company: string;
    title: string;
    dates: Range;
  }[];
  projects: readonly {
    id: string;
    name: string;
    tagline: string;
    year?: number | string | null | undefined;
    stack: readonly string[];
  }[];
  skills: readonly { id: string; title: string; items: readonly string[] }[];
  education: readonly {
    id: string;
    degree: string;
    institution: string;
    startYear?: number | undefined;
    endYear: number;
  }[];
}): IndexCard[] {
  const cards: IndexCard[] = [];
  for (const role of experience) {
    cards.push({
      anchor: anchorOf("station", role.id),
      kind: "station",
      title: role.company,
      line: role.title,
      meta: `${role.dates.start} to ${role.dates.end}`,
    });
  }
  for (const project of projects) {
    const year = project.year == null ? "" : String(project.year);
    const stack = project.stack.slice(0, 3).join(", ");
    cards.push({
      anchor: anchorOf("specimen", project.id),
      kind: "specimen",
      title: project.name,
      line: project.tagline,
      meta: [year, stack].filter(Boolean).join(" / "),
    });
  }
  for (const group of skills) {
    const n = group.items.length;
    cards.push({
      anchor: anchorOf("kit", group.id),
      kind: "kit",
      title: group.title,
      line: group.items.slice(0, 6).join(", ") + (n > 6 ? ", and more" : ""),
      meta: `${n} ${n === 1 ? "item" : "items"}`,
    });
  }
  for (const entry of education) {
    cards.push({
      anchor: anchorOf("schooling", entry.id),
      kind: "schooling",
      title: entry.degree,
      line: entry.institution,
      meta:
        entry.startYear && entry.startYear !== entry.endYear
          ? `${entry.startYear} to ${entry.endYear}`
          : String(entry.endYear),
    });
  }
  return cards;
}

export type CardPose = "past" | "front" | "ahead" | "hidden";

/** How deep behind the front card a card still shows its tab. */
export const AHEAD = 7;
/** How many flicked-past cards still lean in view. */
export const PAST = 3;

/** How card `i` stands when card `front` is pulled up. */
export function cardPose(i: number, front: number): CardPose {
  const d = i - front;
  if (d === 0) return "front";
  if (d > 0) return d <= AHEAD ? "ahead" : "hidden";
  return -d <= PAST ? "past" : "hidden";
}

/** The first card of each section, for the drawer's section stops. */
export function sectionStarts(
  cards: readonly IndexCard[]
): { kind: CardKind; index: number; count: number }[] {
  const out: { kind: CardKind; index: number; count: number }[] = [];
  cards.forEach((card, index) => {
    const last = out.at(-1);
    if (last && last.kind === card.kind) last.count += 1;
    else out.push({ kind: card.kind, index, count: 1 });
  });
  return out;
}

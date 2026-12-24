/**
 * The sunshine card (Resume): the observer's Campbell-Stokes recorder, a
 * glass sphere that focuses the sun onto a ruled card, so every hour of
 * sun burns its own trace and the card keeps the day. Here the card is
 * ruled in years, from the first entry on the resume to this month, and
 * it has three grooves: work (each role burns its months), study (each
 * course its years; a single year is a pin burn) and plates (each
 * featured project a burn at its year). Moving the glass along the card
 * reads it as it stood that month. Pure, so the server draws the card and
 * the page's binder moves the glass by the same numbers.
 */
import { monthName, monthOf, monthOfDate } from "./barograph";

/**
 * The card's own units: how wide the viewBox is, and where the years are
 * ruled across it, inside the brass clips and right of the grooves'
 * names. A phone gets a narrower card, so its figures stay legible.
 */
export type Geometry = { w: number; x0: number; x1: number };
export const WIDE: Geometry = { w: 1000, x0: 178, x1: 966 };
export const NARROW: Geometry = { w: 560, x0: 118, x1: 536 };

export type Groove = "work" | "study" | "plates";
export const GROOVES: readonly Groove[] = ["work", "study", "plates"];
export const GROOVE_NAMES: Record<Groove, string> = {
  work: "Work",
  study: "Study",
  plates: "Plates",
};

export type Burn = {
  /** The resume entry it burns for, so the sheet's own row can be marked. */
  id: string;
  groove: Groove;
  /** Its row within the groove, so two at once never burn over each other. */
  row: number;
  /** Months, counted as `monthOf` counts them. Inclusive. */
  from: number;
  to: number;
  /** A burn known only to the year (a course with one year, a plate): a pin burn. */
  pin: boolean;
};

export type Card = {
  /** The first month on the card (a January) and today's. */
  start: number;
  now: number;
  /** The years ruled on the card. */
  years: number[];
  burns: Burn[];
  /** Rows each groove needs (at least one, so an empty groove is still ruled). */
  rows: Record<Groove, number>;
};

export type CardInput = {
  roles: readonly {
    id: string;
    startDate: string;
    endDate?: string | undefined;
  }[];
  study: readonly {
    id: string;
    startYear?: number | undefined;
    endYear: number;
  }[];
  plates: readonly { id: string; year?: number | null | undefined }[];
};

/**
 * Gives each span the lowest row free when it starts, in order of start,
 * so overlapping spans stack and the rest share the top row.
 */
function stack<T extends { from: number; to: number }>(
  spans: readonly T[]
): { span: T; row: number }[] {
  const ends: number[] = [];
  return [...spans]
    .sort((a, b) => a.from - b.from || a.to - b.to)
    .map((span) => {
      let row = ends.findIndex((end) => end < span.from);
      if (row === -1) row = ends.length;
      ends[row] = span.to;
      return { span, row };
    });
}

/** The card for a resume, to `today`. Entries with no usable date are left off. */
export function cardOf(input: CardInput, today: Date): Card {
  const now = monthOfDate(today);
  const work = input.roles
    .map((r) => ({
      id: r.id,
      from: monthOf(r.startDate),
      to: Math.min(now, r.endDate ? monthOf(r.endDate) : now),
      pin: false,
    }))
    .filter((s) => s.from > 0 && s.from <= now);
  const study = input.study
    .filter((s) => Number.isFinite(s.endYear) && s.endYear * 12 <= now)
    .map((s) => {
      const first = s.startYear ?? s.endYear;
      return {
        id: s.id,
        from: first * 12,
        to: Math.min(now, s.endYear * 12 + 11),
        pin: first === s.endYear,
      };
    });
  const plates = input.plates.flatMap((p) =>
    typeof p.year === "number" && p.year * 12 <= now
      ? [
          {
            id: p.id,
            from: p.year * 12,
            to: Math.min(now, p.year * 12 + 11),
            pin: true,
          },
        ]
      : []
  );
  const burns: Burn[] = [];
  const rows: Record<Groove, number> = { work: 1, study: 1, plates: 1 };
  for (const [groove, spans] of [
    ["work", work],
    ["study", study],
    ["plates", plates],
  ] satisfies [Groove, typeof work][]) {
    for (const { span, row } of stack(spans)) {
      burns.push({ ...span, groove, row });
      rows[groove] = Math.max(rows[groove], row + 1);
    }
  }
  const first = burns.length
    ? Math.min(...burns.map((b) => b.from))
    : now - (now % 12);
  const start = first - (((first % 12) + 12) % 12);
  const years: number[] = [];
  for (let y = start / 12; y * 12 <= now; y++) years.push(y);
  return { start, now, years, burns, rows };
}

/** Months on the card, from its first January to today (never 0). */
export const spanOf = (card: Pick<Card, "start" | "now">) =>
  Math.max(1, card.now - card.start);

/** Where a month stands across the card, in card units. */
export const xAt = (
  month: number,
  card: Pick<Card, "start" | "now">,
  geo: Geometry = WIDE
) =>
  geo.x0 +
  (Math.min(Math.max(month - card.start, 0), spanOf(card)) / spanOf(card)) *
    (geo.x1 - geo.x0);

/** The month under a point across the card (card units), to the nearest. */
export function monthAtX(
  x: number,
  card: Pick<Card, "start" | "now">,
  geo: Geometry = WIDE
) {
  const t = (x - geo.x0) / (geo.x1 - geo.x0);
  return card.start + Math.round(Math.min(Math.max(t, 0), 1) * spanOf(card));
}

/** The burns the glass stands over in a month. */
export const burningAt = (burns: readonly Burn[], month: number) =>
  burns.filter((b) => b.from <= month && month <= b.to);

/**
 * The fullest sets of burns the glass ever stands over: one for each set
 * that no other month's set contains. The panel holds the height of these.
 */
export function fullestBurns(
  card: Pick<Card, "burns" | "start" | "now">
): Burn[][] {
  const sets: Burn[][] = [];
  for (let month = card.start; month <= card.now; month++) {
    const on = burningAt(card.burns, month);
    if (sets.some((set) => on.every((b) => set.includes(b)))) continue;
    for (let i = sets.length - 1; i >= 0; i--)
      if (sets[i]?.every((b) => on.includes(b))) sets.splice(i, 1);
    sets.push(on);
  }
  return sets;
}

/** A unit of the narrow card's row name, per letter, at its type size. */
const NAME_UNIT = 9.5;

/**
 * The narrow card's names for the work grooves: each row's burns, earliest
 * first, written together to the left of the row's first burn, where the
 * card is blank. A row without the room for its names goes unnamed.
 */
export function rowNames<T extends { burn: Burn; mark: string }>(
  entries: readonly T[],
  card: Pick<Card, "start" | "now">,
  geo: Geometry
): { row: number; end: number; names: T[] }[] {
  const rows = new Map<number, T[]>();
  for (const entry of [...entries].sort((a, b) => a.burn.from - b.burn.from)) {
    if (entry.burn.groove !== "work") continue;
    rows.set(entry.burn.row, [...(rows.get(entry.burn.row) ?? []), entry]);
  }
  return [...rows].flatMap(([row, names]) => {
    const first = names[0];
    if (!first) return [];
    const end = xAt(first.burn.from, card, geo) - 12;
    const width = names.map((n) => n.mark).join(", ").length * NAME_UNIT;
    return width <= end - geo.x0 ? [{ row, end, names }] : [];
  });
}

/** What the card reads at a month, said in words for the slider. */
export function readingOf(burns: readonly Burn[], month: number): string {
  const on = burningAt(burns, month);
  const count = (g: Groove, one: string, many: string) => {
    const n = on.filter((b) => b.groove === g).length;
    return n === 0 ? null : n === 1 ? one : `${n} ${many}`;
  };
  const parts = [
    count("work", "one role", "roles"),
    count("study", "studying", "courses"),
    count("plates", "one plate", "plates"),
  ].filter((p) => p !== null);
  return `${monthName(month)}: ${parts.length ? parts.join(", ") : "no sun on the card"}`;
}

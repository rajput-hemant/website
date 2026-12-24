import type { Update, UpdateCategory } from "@/lib/data/types";

/**
 * The seed tray on This season: one cell for every entry in the accessions
 * ledger, sown in the month it was entered, oldest first, as a tray is
 * sown row by row. How far each seedling has come is counted in months from
 * its sowing to the month the tray is looked at (`asOf`), so scrubbing back
 * through the seasons shows the tray as it stood then: later entries still
 * bare soil, earlier ones further on. Nothing here is typed in: every cell
 * is a ledger entry and every age a difference of two real dates.
 */

/** A month as one count (year times 12 plus the month), from an ISO date. */
export function monthOf(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!(month >= 1 && month <= 12)) return null;
  return year * 12 + month - 1;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Sep 2025", for a month count. */
export function monthLabel(month: number): string {
  const year = Math.floor(month / 12);
  return `${MONTHS[month - year * 12] ?? ""} ${year}`;
}

export type TrayCell = {
  id: string;
  /** The month it was sown, as a month count. */
  sown: number;
  date: string;
  text: string;
  category: UpdateCategory;
};

export type Tray = {
  cells: TrayCell[];
  /** The first sowing and the month the tray is shown at by default. */
  from: number;
  to: number;
};

/**
 * The tray from the ledger (any order) and the month it was last noted. The
 * last month is the later of the note and the newest entry, so every entry
 * is sown by the default view. Entries with a date that cannot be read are
 * left out of the tray (they stay in the ledger).
 */
export function trayOf(entries: readonly Update[], noted: string): Tray {
  const cells: TrayCell[] = [];
  for (const entry of entries) {
    const sown = monthOf(entry.date);
    if (sown === null) continue;
    cells.push({
      id: entry.id,
      sown,
      date: entry.date,
      text: entry.text,
      category: entry.category,
    });
  }
  cells.sort((a, b) => a.sown - b.sown || a.date.localeCompare(b.date));
  const first = cells[0]?.sown ?? monthOf(noted) ?? 0;
  const newest = cells.at(-1)?.sown ?? first;
  const to = Math.max(newest, monthOf(noted) ?? newest);
  return { cells, from: Math.min(first, to), to };
}

/** How many cells are sown by `asOf`. */
export const sownBy = (tray: Pick<Tray, "cells">, asOf: number) =>
  tray.cells.filter((cell) => cell.sown <= asOf).length;

/**
 * The stages a seedling passes, by months grown: the seed splits (0), the
 * seed leaves open (1), then the first, second and third pairs of true
 * leaves (3, 9, 18), and from two years a bud. The tray's CSS shows each
 * part from its own threshold, so these are the one place they are set.
 */
export const STAGES: readonly number[] = [0, 1, 3, 9, 18, 24];

/**
 * A cell's stage by `asOf`: 0 is bare soil (not sown yet), then 1 (the seed
 * split) to 6 (in bud), one per threshold in `STAGES` it has passed.
 */
export function stageAt(sown: number, asOf: number): number {
  const age = asOf - sown;
  let stage = 0;
  for (const at of STAGES) if (age >= at) stage += 1;
  return stage;
}

/** The first of January of each year inside the tray's span, as month counts. */
export function yearTicks(from: number, to: number): number[] {
  const ticks: number[] = [];
  for (let m = Math.ceil(from / 12) * 12; m <= to; m += 12) ticks.push(m);
  return ticks;
}

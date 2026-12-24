/**
 * The picture rail under the resume and the conservator's light table in
 * the project space, as plain numbers and words: where frames hang along
 * the rail, how a frame moves to another place, and what each light shows
 * a conservator. Nothing here touches the page, so it is tested alone.
 */

/** A frame's width on the rail, 1 to 2: wider for a longer stack (at most 9 tools count). */
export const frameWidth = (tools: number) =>
  1 + Math.min(9, Math.max(0, tools)) / 9;

export type Slot = { left: number; width: number };

/**
 * The places along the rail, in percent of its length, for frames of the
 * given widths hung in that order with an even gap between and at the ends.
 */
export function railSlots(widths: readonly number[], gap = 0.35): Slot[] {
  const total = widths.reduce((a, w) => a + w, 0) + gap * (widths.length + 1);
  let at = gap;
  return widths.map((w) => {
    const slot = { left: (at / total) * 100, width: (w / total) * 100 };
    at += w + gap;
    return slot;
  });
}

/** The order with the frame at place `from` moved to place `to`, the rest closing up. */
export function rehang<T>(order: readonly T[], from: number, to: number): T[] {
  const next = order.slice();
  if (from < 0 || from >= next.length) return next;
  const [item] = next.splice(from, 1);
  if (item === undefined) return order.slice();
  next.splice(Math.max(0, Math.min(next.length, to)), 0, item);
  return next;
}

/** The place whose centre is nearest a point along the rail (percent). */
export function nearestSlot(slots: readonly Slot[], x: number): number {
  let best = 0;
  let gap = Infinity;
  slots.forEach((s, i) => {
    const d = Math.abs(s.left + s.width / 2 - x);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}

/** Hang by year, oldest first (undated last), keeping the catalogue order for ties. */
export function byYear<T extends { year: number | null; n: number }>(
  works: readonly T[]
): T[] {
  return works
    .slice()
    .sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.n - b.n);
}

/** Hang by size, the longest stack first, keeping the catalogue order for ties. */
export function bySize<T extends { tools: number; n: number }>(
  works: readonly T[]
): T[] {
  return works.slice().sort((a, b) => b.tools - a.tools || a.n - b.n);
}

export type Light = "daylight" | "raking" | "transmitted" | "ultraviolet";

export const LIGHTS: readonly { id: Light; name: string; key: string }[] = [
  { id: "daylight", name: "Daylight", key: "1" },
  { id: "raking", name: "Raking", key: "2" },
  { id: "transmitted", name: "Transmitted", key: "3" },
  { id: "ultraviolet", name: "Ultraviolet", key: "4" },
];

type Study = {
  title: string;
  year: number;
  tags: readonly string[];
  status: string;
  label: string;
  hint: string;
};

const list = (items: readonly string[]) =>
  items.length <= 1
    ? (items[0] ?? "nothing")
    : `${items.slice(0, -1).join(", ")} and ${items.at(-1) ?? ""}`;

/**
 * The conservator's note for a study under one light: each light shows a
 * different part of the study's own record, so turning the lamp reads it.
 */
export function conditionNote(study: Study, light: Light): string {
  switch (light) {
    case "daylight":
      return `${study.title}, ${study.year}, as it hangs: ${study.status.toLowerCase()}.`;
    case "raking":
      return `Raking light brings up the surface, how it is handled. In its own room: ${study.hint}`;
    case "transmitted":
      return `Held to the light, what it shows: ${study.label}`;
    case "ultraviolet":
      return `Under ultraviolet the media fluoresce: ${list(study.tags)}.`;
  }
}

/**
 * The reader's own work in the live bath, kept as an image each time the
 * bath stills after they drew or dropped in it (written by the bath).
 * Should the bath go still for good (the device stepped it down to the
 * poster), the poster shows this instead of the sheet, so the reader's
 * strokes stay where they were. Cleared as soon as the bath lays a sheet.
 */
export type Kept = { url: string; aspect: number; index: number } | null;

let kept: Kept = null;
const listeners = new Set<() => void>();

export const keptNow = (): Kept => kept;

/** Nothing kept, for the server snapshot. */
export const noKept = (): Kept => null;

export function setKept(next: Kept) {
  if (next === kept) return;
  if (kept) URL.revokeObjectURL(kept.url);
  kept = next;
  for (const listener of listeners) listener();
}

export function onKept(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Pen time set by the reader's scroll on a project page: 0 at the top of
 * the story, 1 at its end, or null when no page is reading. The live
 * scene poses the pendulums and reveals the ink at that time instead of
 * drawing on its own clock, so the swing dies as the reader reads, and the
 * pen lifts at the end. A scroll already wakes the shared clock, so the
 * scene renders only while the reader moves.
 */
let current: number | null = null;
const listeners = new Set<() => void>();

export const scrubNow = () => current;

export function setScrub(value: number | null) {
  const next =
    value === null || !Number.isFinite(value)
      ? null
      : Math.min(1, Math.max(0, value));
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

export function onScrub(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

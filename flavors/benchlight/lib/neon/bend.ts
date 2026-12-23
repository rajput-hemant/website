/**
 * How much of a sign is bent so far, 0 to 1: the page's own state on a
 * bench where the bender is still at work (About). The glass is laid
 * over its pattern from the left as the reader feeds it through the
 * burner; the rest of the pattern waits on the paper. It is read by the
 * live bench, the drawn one and the control, and goes back to where the
 * bender left it when the page goes.
 */
export const BEND_START = 0.42;

let current = BEND_START;
const listeners = new Set<() => void>();

export const bent = () => current;

/** Whether the whole sign is bent, and so can be lit. */
export const bentWhole = (value = current) => value >= 0.999;

export function setBent(next: number) {
  const value = Math.min(1, Math.max(0, next));
  if (value === current) return;
  current = value;
  for (const listener of listeners) listener();
}

export function onBend(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

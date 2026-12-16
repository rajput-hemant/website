/**
 * Where the visitor stands on the home walkthrough: the entrance, a work by
 * its catalogue number, or the exit. The page writes it as each station
 * scrolls into the middle of the screen (or a key steps along); the 3D rooms
 * and the drawn plates read it. Dependency-free, so the page's initial JS
 * stays small and the lazy scene chunk can subscribe to the same value.
 */
export type WalkStop = "entrance" | "exit" | number;

let stop: WalkStop = "entrance";
const listeners = new Set<(stop: WalkStop) => void>();

export function currentStop(): WalkStop {
  return stop;
}

export function setStop(next: WalkStop) {
  if (next === stop) return;
  stop = next;
  for (const listener of listeners) listener(stop);
}

export function onStop(listener: (stop: WalkStop) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** A station's `data-stop` attribute, back to a stop. */
export function parseStop(value: string | undefined): WalkStop | null {
  if (value === "entrance" || value === "exit") return value;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

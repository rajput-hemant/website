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

/*
 * A walk by hand: while the visitor drags along the axis, where they stand
 * between stops, as a fraction of the walk's stops in order (0 the door,
 * 1 the first work, and so on). Null when no drag is under way. The live
 * rooms follow it frame by frame; the drawn plates follow the nearest stop.
 */
let drag: number | null = null;
const dragListeners = new Set<(at: number | null) => void>();

export function currentDrag(): number | null {
  return drag;
}

export function setDrag(next: number | null) {
  if (next === drag) return;
  drag = next;
  for (const listener of dragListeners) listener(drag);
}

export function onDrag(listener: (at: number | null) => void) {
  dragListeners.add(listener);
  return () => {
    dragListeners.delete(listener);
  };
}

/**
 * Where a drag along the axis lets go: the throw carries on for a moment
 * (`velocity` in stops a second, `glide` seconds of it), then the walk
 * settles on the nearest stop, never past either end.
 */
export function landing(
  at: number,
  velocity: number,
  count: number,
  glide = 0.28
): number {
  if (count <= 0) return 0;
  const thrown = at + Math.max(-2, Math.min(2, velocity * glide));
  return Math.max(0, Math.min(count - 1, Math.round(thrown)));
}

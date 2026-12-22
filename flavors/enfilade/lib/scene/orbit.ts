/**
 * Where the visitor stands around the one work on a catalogue entry: an
 * angle on the orbit (`ORBIT` in hall.ts). The page writes it as a guide
 * stop is reached or the walk-around control moves; the 3D room eases the
 * camera toward it and the drawn plates swap to the nearest stop.
 * Dependency-free, like walk.ts, so it costs the page nothing.
 */
let angle = 0;
let stop = 0;
const listeners = new Set<() => void>();

export const currentAngle = () => angle;
export const currentGuideStop = () => stop;

/** Stand at `next` radians; `guide` is the stop it belongs to, for the plates. */
export function setOrbit(next: number, guide: number) {
  if (next === angle && guide === stop) return;
  angle = next;
  stop = guide;
  for (const listener of listeners) listener();
}

export function onOrbit(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

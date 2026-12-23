/**
 * The glass in the visitor's hand: how far it has been dragged from its
 * place on the bench, in CSS pixels (+y down, as the page reads), and
 * whether it is held. The bench's grip writes it; the live glass reads it
 * every frame it is awake and the drawn lens reads the same offset as CSS
 * variables, so both move together. Released, the glass goes home.
 */
export type Hold = { x: number; y: number; held: boolean };

const state: Hold = { x: 0, y: 0, held: false };
const listeners = new Set<() => void>();

/** The current hold; read it, never write it. */
export const hold: Readonly<Hold> = state;

export function setHold(x: number, y: number, held: boolean) {
  if (state.x === x && state.y === y && state.held === held) return;
  state.x = x;
  state.y = y;
  state.held = held;
  for (const listener of listeners) listener();
}

export function onHold(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** How much of the glass may leave the plate at its edges, as a share of its size. */
export const OVERHANG = 0.18;

/**
 * Keeps a drag inside the bench: the glass (`glassW` by `glassH`, centred
 * at `home`, an offset from the bench's centre) may hang `OVERHANG` of
 * itself past any edge of the `benchW` by `benchH` bench, no more.
 */
export function clampHold(
  x: number,
  y: number,
  bench: { width: number; height: number },
  glass: { width: number; height: number },
  home: { x: number; y: number } = { x: 0, y: 0 }
): { x: number; y: number } {
  const roomX = Math.max(
    0,
    (bench.width - glass.width) / 2 + glass.width * OVERHANG
  );
  const roomY = Math.max(
    0,
    (bench.height - glass.height) / 2 + glass.height * OVERHANG
  );
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, v));
  return {
    x: clamp(x, -roomX - home.x, roomX - home.x),
    y: clamp(y, -roomY - home.y, roomY - home.y),
  };
}

/** Whether a point (from the glass's centre, in px) lies on a `width` by `height` oval glass. */
export function onGlass(
  dx: number,
  dy: number,
  width: number,
  height: number
): boolean {
  if (width <= 0 || height <= 0) return false;
  const u = dx / (width / 2);
  const v = dy / (height / 2);
  return u * u + v * v <= 1;
}

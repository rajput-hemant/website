/**
 * How the pointer bends the field, shared by the live chamber and the
 * still: travel across the plate pumps a bend energy that fades on its
 * own, and the field's gain is that energy, tightening the spirals under
 * a passing pointer and loosening them under a held button.
 */
export const BEND = {
  /** Energy per unit of plate travel. */
  pump: 4.5,
  /** How fast a bend fades, per second. */
  relax: 1.6,
  /** Gain from a passing pointer (tightens) and a held button (loosens). */
  tighten: 1.7,
  loosen: -0.6,
  /** Below this the bend is over. */
  rest: 0.003,
};

/** The energy after `dt` seconds with `travel` of fresh pointer travel. */
export function bendEnergy(energy: number, travel: number, dt: number): number {
  const pumped = travel > 0 ? Math.min(1, energy + travel * BEND.pump) : energy;
  const faded = pumped * Math.exp(-dt * BEND.relax);
  return faded < BEND.rest ? 0 : faded;
}

/** The field's gain for an energy, with a button held or not. */
export const bendGain = (energy: number, pressed: boolean) =>
  energy * (pressed ? BEND.loosen : BEND.tighten);

/**
 * Whether a bend has moved enough since the last restep to be worth
 * stepping the tracks again: the gain by more than a hair, or the bend's
 * centre by more than a hundredth of a chamber unit. A bend reaching zero
 * always is, so the tracks come back exactly to rest.
 */
export function bendMoved(
  gain: number,
  x: number,
  y: number,
  last: { gain: number; x: number; y: number }
): boolean {
  if (gain === last.gain && x === last.x && y === last.y) return false;
  if (gain === 0) return last.gain !== 0;
  if (last.gain === 0) return true;
  return (
    Math.abs(gain - last.gain) > 0.01 ||
    Math.hypot(x - last.x, y - last.y) > 0.01
  );
}

type Listener = () => void;
let bending = false;
const listeners = new Set<Listener>();

/** Whether the live field is bent right now: the scene holds its frame-rate sampler meanwhile. */
export const isBending = () => bending;

export function setBending(next: boolean) {
  if (next === bending) return;
  bending = next;
  for (const l of listeners) l();
}

export function onBending(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

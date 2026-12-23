/**
 * The run's choice (About, and the cover's fan): which plate of the fan
 * stands lifted and which the caption names. A row pointed at or focused,
 * or a mouse pointing across the fan, shows its plate while it is held
 * there; a tap or a click on the fan picks a plate by where it lands and
 * holds it lifted until the next tap (the same plate again lays it back).
 * After a tap the plate under the pointer stays quiet until the pointer
 * moves on to another plate, so a click that lays a plate back is not
 * undone by the pointer still resting on it. Pure.
 */
export type RunChoice = {
  /** The plate a tap holds lifted. */
  held: number | null;
  /** The plate in hand: a row pointed at or focused, or the fan under a mouse. */
  pointed: number | null;
  /** The last plate pointed at on the fan, which the caption keeps naming after the pointer leaves. */
  named: number | null;
  /** The plate just tapped, which pointing ignores until the pointer reaches another. */
  quiet: number | null;
};

export const emptyChoice = (): RunChoice => ({
  held: null,
  pointed: null,
  named: null,
  quiet: null,
});

/** The plate shown lifted: the one in hand, else the one held. */
export const shownOf = (c: RunChoice) => c.pointed ?? c.held;

/** The plate the caption names: the one in hand, else the one held, else the last pointed at. */
export const namedOf = (c: RunChoice) => c.pointed ?? c.held ?? c.named;

/**
 * A mouse over plate `pick` of the fan (null: over no plate, which hands
 * nothing): points at it, unless it is the one just tapped.
 */
export function pointAt(c: RunChoice, pick: number | null): RunChoice {
  if (pick === null) return c.pointed === null ? c : { ...c, pointed: null };
  if (pick === c.quiet) return c;
  if (pick === c.pointed) return c;
  return { ...c, pointed: pick, named: pick, quiet: null };
}

/** The keyboard puts plate `pick` in hand: it lifts and is named, whatever was tapped. */
export const stepTo = (c: RunChoice, pick: number): RunChoice => ({
  ...c,
  pointed: pick,
  named: pick,
  quiet: null,
});

/** The pointer has left the fan: nothing in hand, the caption keeps its name. */
export const leaveFan = (c: RunChoice): RunChoice => ({
  ...c,
  pointed: null,
  quiet: null,
});

/**
 * A tap on plate `pick` (null: on no plate, which changes nothing): picks
 * it, or lays it back if it was the one held.
 */
export function tapAt(c: RunChoice, pick: number | null): RunChoice {
  if (pick === null) return c;
  return {
    held: pick === c.held ? null : pick,
    pointed: null,
    named: null,
    quiet: pick,
  };
}

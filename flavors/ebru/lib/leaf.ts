/**
 * A leaf follows the hand over this share of the book's width, from flat
 * to upright; there the hand lets it go and it falls the rest of the way.
 */
export const TURN_REACH = 0.4;

/**
 * How far a sideways drag of `dx` pixels has taken a leaf in a book
 * `width` wide, 0 to 1 (1: upright, where it is let go): drawn leftward to
 * turn it over (`way` 1), rightward to bring the last one back (`way` -1).
 * A drag the other way is no turn.
 */
export function turnForDrag(dx: number, width: number, way: 1 | -1): number {
  const reach = Math.max(1, width * TURN_REACH);
  return Math.min(1, Math.max(0, (-way * dx) / reach));
}

/**
 * The leaf's turn as drawn, 0 (open, flat) to 1 (turned over), for a drag
 * that has taken it `turn` of the way: over, it rises from flat to upright
 * under the hand; back, it is picked up upright at the spine and laid
 * down flat. The hand never holds it past upright, where only its edge
 * would show.
 */
export function shownTurn(turn: number, way: 1 | -1): number {
  const t = Math.min(1, Math.max(0, turn));
  return way === 1 ? t / 2 : (1 - t) / 2;
}

/** A leaf follows the hand over this share of the book's width. */
export const TURN_REACH = 0.75;

/**
 * How far a sideways drag of `dx` pixels has turned a leaf in a book
 * `width` wide, 0 to 1: drawn leftward to turn it over (`way` 1), rightward
 * to bring the last one back (`way` -1). A drag the other way is no turn.
 */
export function turnForDrag(dx: number, width: number, way: 1 | -1): number {
  const reach = Math.max(1, width * TURN_REACH);
  return Math.min(1, Math.max(0, (-way * dx) / reach));
}

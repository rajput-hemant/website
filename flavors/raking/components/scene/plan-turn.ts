/**
 * The stone plan's turn and its picked stone, written by the plan on the
 * page and read by the live scene each frame: the scene eases its eye to
 * the turn and rings the picked stone. Changing either wakes the clock.
 * Tiny on purpose, so the page can write it without the scene chunk.
 */
export const plan = {
  /** Degrees, clockwise: where the plan should come to rest. */
  turn: 0,
  /** Index of the picked stone. */
  picked: 0,
};

const listeners = new Set<() => void>();

export function setPlan(next: { turn?: number; picked?: number }) {
  const turn = next.turn ?? plan.turn;
  const picked = next.picked ?? plan.picked;
  if (turn === plan.turn && picked === plan.picked) return;
  plan.turn = turn;
  plan.picked = picked;
  for (const listener of listeners) listener();
}

export function onPlan(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

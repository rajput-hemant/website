/**
 * The objective turret's arithmetic: which objective a path is under, and
 * how far to turn to reach one the short way round. No DOM, so it is tested
 * on its own.
 */

/** The objective a public path sits under: an exact page, else the page it is inside, else -1 (a 404). */
export function objectiveFor(
  pathname: string,
  hrefs: readonly string[]
): number {
  let best = -1;
  let length = -1;
  hrefs.forEach((href, i) => {
    const hit =
      href === "/"
        ? pathname === "/"
        : pathname === href || pathname.startsWith(`${href}/`);
    if (hit && href.length > length) {
      best = i;
      length = href.length;
    }
  });
  return best;
}

/**
 * The turn (in objective steps, unbounded) that shows `target` in the beam
 * and is nearest to `from`, so the turret never spins the long way round.
 */
export function nearestTurn(from: number, target: number, count: number) {
  if (count <= 0) return from;
  const base = ((Math.round(from) % count) + count) % count;
  let delta = (((target - base) % count) + count) % count;
  if (delta > count / 2) delta -= count;
  return Math.round(from) + delta;
}

/** The objective in the beam at an unbounded `turn`. */
export const objectiveAt = (turn: number, count: number) =>
  count <= 0 ? 0 : ((Math.round(turn) % count) + count) % count;

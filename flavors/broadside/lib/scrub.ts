/**
 * What a finger's move so far means on a scrubbed strip: past `slop` and
 * mostly sideways it scrubs, past `slop` and mostly upright it is the page
 * scrolling (the strip lets it go), otherwise it is still too soon to say.
 */
export function scrubIntent(
  dx: number,
  dy: number,
  slop = 8
): "wait" | "scrub" | "scroll" {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  if (y > slop && y >= x) return "scroll";
  if (x > slop && x > y) return "scrub";
  return "wait";
}

/** Where `clientX` falls across a box `width` pixels wide from `left`, 0 to 1. */
export function shareAt(clientX: number, left: number, width: number): number {
  if (!(width > 0) || !Number.isFinite(clientX)) return 0;
  return Math.min(1, Math.max(0, (clientX - left) / width));
}

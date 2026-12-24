/**
 * What a finger's move so far means on a scrubbed range: past `slop` and
 * mostly sideways it scrubs, past `slop` and mostly upright it is the page
 * scrolling (the range lets it go), otherwise it is still too soon to say.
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

/** Where `clientX` falls along a native range's travel, 0 to 1, the thumb's half width in from each end. */
export function travelAt(
  clientX: number,
  left: number,
  width: number,
  half: number
): number {
  const span = width - 2 * half;
  if (!(span > 0)) return 0;
  return Math.min(1, Math.max(0, (clientX - left - half) / span));
}

/**
 * What a press's move so far means on an object turned or flicked sideways
 * (the xylarium disc on /work, the card index on /resume): past `slop` and
 * mostly sideways it drags the object, past `slop` and mostly upright it is
 * the page scrolling (the object lets it go), otherwise it is too soon to
 * say, and a release then is a tap.
 */
export function sideIntent(
  dx: number,
  dy: number,
  slop = 8
): "wait" | "drag" | "scroll" {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  if (y > slop && y >= x) return "scroll";
  if (x > slop && x > y) return "drag";
  return "wait";
}

/** The step a key asks of a one-stop group of `count` items, from `index`: null for a key it does not take. */
export function keyStep(
  key: string,
  index: number,
  count: number
): number | null {
  if (count <= 0) return null;
  const last = count - 1;
  const clamp = (n: number) => Math.min(last, Math.max(0, n));
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return clamp(index + 1);
    case "ArrowLeft":
    case "ArrowUp":
      return clamp(index - 1);
    case "PageDown":
      return clamp(index + 3);
    case "PageUp":
      return clamp(index - 3);
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return null;
  }
}

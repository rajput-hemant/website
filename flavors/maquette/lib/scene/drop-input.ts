/**
 * A click on the live model's stage, waiting for the next frame to ray-cast
 * it onto the site (the 404's "place a block"). Written by the scene's input
 * binding, read and cleared by the world. Stage coordinates, -1..1.
 */
export const dropClick = { pending: false, x: 0, y: 0 };

/** Notes a click at client (`x`, `y`) over `host`; whether it was taken. */
export function noteDrop(host: HTMLElement, x: number, y: number) {
  const r = host.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return false;
  dropClick.x = ((x - r.left) / r.width) * 2 - 1;
  dropClick.y = 1 - ((y - r.top) / r.height) * 2;
  dropClick.pending = true;
  return true;
}

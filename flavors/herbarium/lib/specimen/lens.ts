/**
 * The hand lens over a specimen sheet: how far the sheet's mount is zoomed
 * and panned, in the slot's CSS px. The deep sheet writes it from its pan
 * and zoom; the live scene reads it every frame it draws, so the plant under
 * glass is framed exactly like its plate, and a pan gives the plant a push.
 * One mutable object, so a drag allocates nothing.
 */
export type Lens = {
  x: number;
  y: number;
  scale: number;
  /** The slot's size when the lens was set. */
  width: number;
  height: number;
  /** Bumped on every change, so a reader can tell it moved. */
  rev: number;
  /** Sideways travel since the scene last read it, as a share of the width. */
  push: number;
};

export const lens: Lens = {
  x: 0,
  y: 0,
  scale: 1,
  width: 0,
  height: 0,
  rev: 0,
  push: 0,
};

const listeners = new Set<() => void>();

export function setLens(
  x: number,
  y: number,
  scale: number,
  width: number,
  height: number
) {
  if (width > 0 && scale === lens.scale) lens.push += (x - lens.x) / width;
  lens.x = x;
  lens.y = y;
  lens.scale = scale;
  lens.width = width;
  lens.height = height;
  lens.rev += 1;
  for (const listener of listeners) listener();
}

/** Back to the whole sheet (a page without a lens). */
export const resetLens = () => setLens(0, 0, 1, lens.width, lens.height);

/** Takes the push accumulated since the last call. */
export function takePush(): number {
  const push = lens.push;
  lens.push = 0;
  return push;
}

export function onLens(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export type Offset = { x: number; y: number; width: number; height: number };

/**
 * The camera's view offset with the lens applied, written into `out`: the
 * region of the full frame the zoomed, panned slot shows. The base region
 * as it is at scale 1 with no pan, or for a lens with no size.
 */
export function lensOffset(
  base: Readonly<Offset>,
  l: Pick<Lens, "x" | "y" | "scale" | "width" | "height">,
  out: Offset
): Offset {
  const off =
    (l.scale === 1 && l.x === 0 && l.y === 0) ||
    !(l.width > 0) ||
    !(l.height > 0) ||
    !(l.scale > 0);
  out.x = off ? base.x : base.x + (-l.x / l.scale / l.width) * base.width;
  out.y = off ? base.y : base.y + (-l.y / l.scale / l.height) * base.height;
  out.width = off ? base.width : base.width / l.scale;
  out.height = off ? base.height : base.height / l.scale;
  return out;
}

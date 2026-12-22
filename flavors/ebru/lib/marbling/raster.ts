import { compile, inkAt, type Op, type Walker } from "./marble";
import { channels, type Pigment } from "./pigments";

export type Crop = { x0: number; y0: number; x1: number; y1: number };

/** The whole bath, 2:1. */
export const WHOLE: Crop = { x0: 0, y0: 0, x1: 2, y1: 1 };
/** The middle 4:5: a tall stage. */
export const TALL: Crop = { x0: 0.6, y0: 0, x1: 1.4, y1: 1 };
/** The middle square: a plate. */
export const SQUARE: Crop = { x0: 0.5, y0: 0, x1: 1.5, y1: 1 };

/** The colour table: each ink's RGB, then the paper's (bare size and clear drops). */
function table(inks: readonly Pigment[], paper: Pigment): Uint8Array {
  const out = new Uint8Array((inks.length + 1) * 3);
  const c: [number, number, number] = [0, 0, 0];
  inks.forEach((ink, i) => {
    channels(ink.hex, c);
    out[i * 3] = Math.round(c[0] * 255);
    out[i * 3 + 1] = Math.round(c[1] * 255);
    out[i * 3 + 2] = Math.round(c[2] * 255);
  });
  channels(paper.hex, c);
  const p = inks.length * 3;
  out[p] = Math.round(c[0] * 255);
  out[p + 1] = Math.round(c[1] * 255);
  out[p + 2] = Math.round(c[2] * 255);
  return out;
}

/**
 * Pulls a sheet: the ink at every pixel of `crop`, `width` by `height`, as
 * RGB bytes. Each pixel is sampled at its centre; where a neighbour landed
 * in another ink, the pixel is sampled four times more and averaged, so
 * the veins are smooth without paying for four samples everywhere.
 */
export function pull(
  ops: readonly Op[],
  inks: readonly Pigment[],
  paper: Pigment,
  width: number,
  height: number,
  crop: Crop = WHOLE
): Uint8Array {
  const prog = compile(ops);
  const colours = table(inks, paper);
  const paperSlot = inks.length;
  const slot = (ink: number) =>
    ink >= 0 && ink < inks.length ? ink : paperSlot;
  const sx = (crop.x1 - crop.x0) / width;
  const sy = (crop.y1 - crop.y0) / height;
  const walker: Walker = { x: 0, y: 0 };
  const ids = new Uint8Array(width * height);
  for (let j = 0; j < height; j++) {
    const y = crop.y0 + (j + 0.5) * sy;
    for (let i = 0; i < width; i++) {
      ids[j * width + i] = slot(
        inkAt(prog, crop.x0 + (i + 0.5) * sx, y, walker)
      );
    }
  }
  const rgb = new Uint8Array(width * height * 3);
  // Two more samples on the diagonals, averaged with the centre.
  const offsets = [-0.28, 0.28];
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const at = j * width + i;
      const id = ids[at] ?? paperSlot;
      const edge =
        (i > 0 && ids[at - 1] !== id) ||
        (i < width - 1 && ids[at + 1] !== id) ||
        (j > 0 && ids[at - width] !== id) ||
        (j < height - 1 && ids[at + width] !== id);
      if (!edge) {
        rgb[at * 3] = colours[id * 3] ?? 0;
        rgb[at * 3 + 1] = colours[id * 3 + 1] ?? 0;
        rgb[at * 3 + 2] = colours[id * 3 + 2] ?? 0;
        continue;
      }
      let r = colours[id * 3] ?? 0;
      let g = colours[id * 3 + 1] ?? 0;
      let b = colours[id * 3 + 2] ?? 0;
      for (let k = 0; k < offsets.length; k++) {
        const o = offsets[k] ?? 0;
        const s = slot(
          inkAt(
            prog,
            crop.x0 + (i + 0.5 + o) * sx,
            crop.y0 + (j + 0.5 + (k === 0 ? o : -o)) * sy,
            walker
          )
        );
        r += colours[s * 3] ?? 0;
        g += colours[s * 3 + 1] ?? 0;
        b += colours[s * 3 + 2] ?? 0;
      }
      rgb[at * 3] = Math.round(r / 3);
      rgb[at * 3 + 1] = Math.round(g / 3);
      rgb[at * 3 + 2] = Math.round(b / 3);
    }
  }
  return rgb;
}

/** A band across the middle of the bath: an endpaper strip. */
export const BAND: Crop = { x0: 0, y0: 0.2, x1: 2, y1: 0.8 };

/** A narrow upright strip through the middle: a blade of the fan deck. */
export const BLADE: Crop = { x0: 0.88, y0: 0, x1: 1.12, y1: 1 };

export type CropName = "wide" | "tall" | "square" | "band" | "blade";

export const CROPS: Record<CropName, Crop> = {
  wide: WHOLE,
  tall: TALL,
  square: SQUARE,
  band: BAND,
  blade: BLADE,
};

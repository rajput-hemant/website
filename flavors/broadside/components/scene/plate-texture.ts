import type { Plate } from "@/flavors/broadside/lib/plates";
import { PLATE_H, PLATE_W } from "@/flavors/broadside/lib/scene/plate-layout";
import { CanvasTexture, SRGBColorSpace } from "three";

import { tokenColor } from "@/lib/scene/colors";

import { drawPlate, plateFonts, type PlateColors } from "./draw-plate";

/** The plate colours, read from the theme's tokens. */
export function readPlateColors(): PlateColors {
  return {
    paper: tokenColor("--color-scene-paper", "#f8f6ee"),
    ink: tokenColor("--color-scene-ink", "#0c0d0b"),
    signal: tokenColor("--color-scene-signal", "#c9f23a"),
    onSignal: tokenColor("--color-on-signal", "#0c0d0b"),
  };
}

/**
 * The printed face of the sheet: a 2D canvas the plate is drawn on, uploaded
 * as a texture only when a new plate (or a new theme, or the loaded fonts)
 * is printed. `shown` is the plate on the paper now.
 */
export function createPlateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = PLATE_W;
  canvas.height = PLATE_H;
  const ctx = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  let colors = readPlateColors();
  let shown: Plate | null = null;

  const print = (plate: Plate) => {
    shown = plate;
    if (!ctx) return;
    drawPlate(ctx, plate, colors, plateFonts());
    texture.needsUpdate = true;
  };

  return {
    texture,
    print,
    get shown() {
      return shown;
    },
    /** Prints the shown plate again, e.g. with the theme's new colours. */
    reprint(next: PlateColors = colors) {
      colors = next;
      if (shown) print(shown);
    },
    dispose() {
      texture.dispose();
    },
  };
}

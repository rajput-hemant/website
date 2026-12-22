import type { SheetWindow } from "./poses";

/**
 * What the reader sets on the relief, shared by the controls (DOM) and the
 * world (three.js) without importing either: the sun the hill shading comes
 * from, the contour interval, and a window the reader has panned or zoomed
 * to. The world reads it every frame it draws; a control that changes it
 * calls `kick()` so one more frame is drawn.
 */
export const instruments: {
  sunBearing: number;
  sunElevation: number;
  interval: number;
  view: SheetWindow | null;
} = {
  /** Sun bearing in degrees clockwise from north; 315 is the classic north-west light. */
  sunBearing: 315,
  /** Sun elevation in degrees above the horizon. */
  sunElevation: 45,
  /** Months between contours: 1, 2 (the sheet's own) or 4. */
  interval: 2,
  /** A window the reader chose, or null for the page's own. */
  view: null,
};

/** The light direction for a sun at this bearing and elevation, in the relief's world axes (x east, y up, z south). */
export function sunVector(bearing: number, elevation: number) {
  const b = (bearing * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  return {
    x: Math.sin(b) * Math.cos(e),
    y: Math.sin(e),
    z: -Math.cos(b) * Math.cos(e),
  };
}

/** Puts every instrument back as the page set it, on leaving a page. */
export function resetInstruments() {
  instruments.sunBearing = 315;
  instruments.sunElevation = 45;
  instruments.interval = 2;
  instruments.view = null;
}

import type { WebGLRenderer } from "three";

import { kick } from "@/lib/scene/clock";

/**
 * The lifted sheet, drawn by the bath's own session: one WebGL context and
 * one clock for the page. The lift's hand (`lift-hand.tsx`) hands a figure
 * in here; the bath's frame (`world.tsx`), which runs on the shared clock
 * under its SceneMonitor, asks it to draw before the bath is drawn, so the
 * lift's frames are the session's frames and count toward its tier. A
 * figure that is still moving asks the clock for another frame; at rest it
 * asks for none, and the clock sleeps.
 */
export type LiftFigure = {
  /**
   * Draws the figure with the session's renderer if it needs it (`dt` in
   * seconds), and says whether it is still moving.
   */
  draw: (gl: WebGLRenderer, dt: number) => boolean;
};

let figure: LiftFigure | null = null;

/** Hands a figure to the session (null takes it back), and asks for a frame. */
export function setLiftFigure(next: LiftFigure | null) {
  figure = next;
  if (next) kick();
}

/** Asks the session for a frame for the figure (a scroll, a drag, a new face). */
export function wakeLift() {
  if (figure) kick();
}

/** Called from the bath's frame, before the bath is drawn. */
export function drawLift(gl: WebGLRenderer, dt: number) {
  if (figure?.draw(gl, dt)) kick();
}

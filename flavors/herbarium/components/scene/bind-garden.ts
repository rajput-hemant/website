import { bedStore } from "@/flavors/herbarium/lib/bed";
import { isBedBoard } from "@/flavors/herbarium/lib/specimen/bed-layout";
import { onLens } from "@/flavors/herbarium/lib/specimen/lens";
import { onSow } from "@/flavors/herbarium/lib/specimen/sow";
import { isSliceBoard } from "@/flavors/herbarium/lib/xylem-slice";
import type { Object3D, PerspectiveCamera } from "three";

import { kick } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { Bed } from "./bed";
import { Garden, type Pointer } from "./garden";
import { Slice, type SliceColors } from "./slice";

export type GardenColors = Parameters<Garden["setColors"]>[0];

export const readThemeColors = (): GardenColors => ({
  ink: tokenColor("--color-scene-ink", "#1f2620"),
  leaf: tokenColor("--color-scene-leaf", "#6c8757"),
  dried: tokenColor("--color-scene-dried", "#a88a55"),
  bloom: tokenColor("--color-scene-bloom", "#6a4aa0"),
  accent: tokenColor("--color-accent", "#5b3f8f"),
});

export const readSliceColors = (): SliceColors => ({
  ink: tokenColor("--color-ink", "#1f2620"),
  leaf: tokenColor("--color-leaf", "#6c8757"),
  dried: tokenColor("--color-dried", "#a88a55"),
  accent: tokenColor("--color-accent", "#5b3f8f"),
  sheet: tokenColor("--color-sheet", "#f4efe2"),
});

type Mode = "garden" | "bed" | "slice";

/**
 * Makes a garden in `scene` and attaches everything it listens to: the
 * slot's board, the theme and the sow button. `detach` undoes all of it
 * and frees the GPU, so mounting twice (StrictMode) or remounting leaves
 * exactly one live garden and no stray listeners.
 */
export function bindGarden(
  scene: Object3D,
  slot: { readonly current: HTMLElement } | null,
  readColors: () => GardenColors = readThemeColors
) {
  const garden = new Garden();
  const bed = new Bed();
  // The field record lends the scene its xylarium slice instead of a plant.
  const slice = new Slice();
  scene.add(garden.root, bed.root, slice.root);
  const colors = readColors();
  garden.setColors(colors);
  bed.setColors(colors);
  slice.setColors(readSliceColors());
  let host = slot?.current ?? null;
  // The key's page lends the scene a bed of every specimen instead of one.
  let shown: Mode = "garden";
  // The bed always arrives over its poster, drawn grown in the same place,
  // so it is set down grown too rather than sown again from seed.
  const mode = (board: string | null) => {
    const next: Mode = isSliceBoard(board)
      ? "slice"
      : isBedBoard(board)
        ? "bed"
        : "garden";
    if (next === "bed" && board)
      bed.show(board, bedStore.getState().alive, true);
    if (next === "slice" && !slice.show(board)) return;
    if (next !== shown) {
      shown = next;
      garden.invalidate();
      bed.invalidate();
      slice.invalidate();
    }
    garden.root.visible = shown === "garden";
    bed.root.visible = shown === "bed";
    slice.root.visible = shown === "slice";
  };
  const first = sceneStore.getState().board;
  mode(first);
  garden.show(first, "instant");
  const offBed = bedStore.subscribe((state) => {
    bed.setAlive(state.alive);
    kick();
  });
  const offBoard = sceneStore.subscribe((state, prev) => {
    if (state.board === prev.board) return;
    mode(state.board);
    // A new sheet (a navigation) grows its plant from seed in place; the
    // same sheet with a new board (a selection) lets the old one withdraw.
    const next = slot?.current ?? null;
    garden.show(state.board, next === host ? "regrow" : "sprout");
    host = next;
    kick();
  });
  const offTheme = watchTheme(() => {
    const next = readColors();
    garden.setColors(next);
    bed.setColors(next);
    slice.setColors(readSliceColors());
    kick();
  });
  const offSow = onSow(() => {
    garden.sow();
    kick();
  });
  // A zoom or pan of the sheet reframes the plant and may sway it.
  const offLens = onLens(kick);
  kick();
  return {
    garden,
    /** One frame of whichever is on show; whether anything still moves. */
    frame: (
      dt: number,
      pointer: Pointer,
      camera: PerspectiveCamera,
      aspect: number
    ) =>
      shown === "slice"
        ? slice.frame(camera, aspect)
        : shown === "bed"
          ? bed.frame(dt, pointer, camera, aspect)
          : garden.frame(dt, pointer, camera, aspect),
    detach() {
      offBoard();
      offTheme();
      offSow();
      offLens();
      offBed();
      garden.dispose();
      bed.dispose();
      slice.dispose();
    },
  };
}

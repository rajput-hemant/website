import { onSow } from "@/flavors/herbarium/lib/specimen/sow";
import type { Object3D } from "three";

import { kick } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { Garden } from "./garden";

export type GardenColors = Parameters<Garden["setColors"]>[0];

export const readThemeColors = (): GardenColors => ({
  ink: tokenColor("--color-scene-ink", "#1f2620"),
  leaf: tokenColor("--color-scene-leaf", "#6c8757"),
  dried: tokenColor("--color-scene-dried", "#a88a55"),
  bloom: tokenColor("--color-scene-bloom", "#6a4aa0"),
  accent: tokenColor("--color-accent", "#5b3f8f"),
});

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
  scene.add(garden.root);
  garden.setColors(readColors());
  let host = slot?.current ?? null;
  garden.show(sceneStore.getState().board, "instant");
  const offBoard = sceneStore.subscribe((state, prev) => {
    if (state.board === prev.board) return;
    // A new sheet (a navigation) grows its plant from seed in place; the
    // same sheet with a new board (a selection) lets the old one withdraw.
    const next = slot?.current ?? null;
    garden.show(state.board, next === host ? "regrow" : "sprout");
    host = next;
    kick();
  });
  const offTheme = watchTheme(() => {
    garden.setColors(readColors());
    kick();
  });
  const offSow = onSow(() => {
    garden.sow();
    kick();
  });
  kick();
  return {
    garden,
    detach() {
      offBoard();
      offTheme();
      offSow();
      garden.dispose();
    },
  };
}

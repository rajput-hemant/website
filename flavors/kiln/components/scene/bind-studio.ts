import { currentLift, onLift, onTurnPot } from "@/flavors/kiln/lib/look";
import { onRethrow, setStanding } from "@/flavors/kiln/lib/rethrow";
import {
  currentCut,
  currentDip,
  currentEntrance,
  onCut,
  onDip,
} from "@/flavors/kiln/lib/studio-bus";
import type { Object3D } from "three";

import { kick, motionOn } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { Studio } from "./studio";
import { turn, turnBy } from "./turn";
import type { StudioLight } from "./vessel-material";

export type StudioColors = {
  light: StudioLight;
  shadow: string;
  wheel: string;
};

export const readThemeColors = (): StudioColors => ({
  light: {
    key: tokenColor("--color-scene-key", "#fff4e6"),
    sky: tokenColor("--color-scene-sky", "#f2efe9"),
    floor: tokenColor("--color-scene-floor", "#cdb79a"),
  },
  shadow: tokenColor("--color-scene-shadow", "#4a3826"),
  wheel: tokenColor("--color-scene-wheel", "#8d8a84"),
});

/**
 * Makes a studio in `scene` and attaches everything it listens to: the
 * slot's board, the tier, the theme and the "throw it again" button. `detach` undoes
 * all of it and frees the GPU, so a StrictMode double mount or a remount
 * leaves exactly one studio and no stray listeners.
 */
export function bindStudio(
  scene: Object3D,
  quality: 1 | 2,
  readColors: () => StudioColors = readThemeColors,
  moving: () => boolean = motionOn
) {
  const studio = new Studio(quality);
  scene.add(studio.root);
  const paint = () => {
    const colors = readColors();
    studio.setColors(colors.light, colors.shadow, colors.wheel);
  };
  paint();
  // The poster shows the finished pot, so the first live frame does too.
  studio.show(sceneStore.getState().board, "instant");
  studio.dip(currentDip(), false);
  studio.setCut(currentCut(), false);
  const offBoard = sceneStore.subscribe((state, prev) => {
    if (state.board === prev.board) return;
    // The shelf sets each pot down and turns it round; a page throws it.
    const mode = !moving()
      ? "instant"
      : currentEntrance() === "present"
        ? "present"
        : "throw";
    studio.show(state.board, mode);
    setStanding(studio.standing);
    kick();
  });
  const offDip = onDip((glaze) => {
    studio.dip(glaze, moving());
    setStanding(studio.standing);
    kick();
  });
  const offCut = onCut((amount) => {
    studio.setCut(amount, moving());
    setStanding(studio.standing);
    kick();
  });
  // A step down (or the visitor's own "low" setting) swaps the heavy
  // material for the light one; tier 0 hands the slot back to the poster.
  const offTier = sceneStore.subscribe((state, prev) => {
    if (state.tier === prev.tier || state.tier === 0) return;
    if (studio.setQuality(state.tier === 2 ? 2 : 1)) kick();
  });
  const offTheme = watchTheme(() => {
    paint();
    kick();
  });
  const offThrow = onRethrow((hand) => {
    if (!moving()) return;
    if (hand === "rest" || hand === "run") studio.letGo(hand === "run");
    else studio.rethrow(hand === "hold");
    setStanding(studio.standing);
    kick();
  });
  // The view's tilt (a hand, a key or "Look inside") and a key's turn.
  turn.lift = currentLift();
  const offLift = onLift(() => {
    turn.lift = currentLift();
    kick();
  });
  const offTurn = onTurnPot((radians) => turnBy(radians, moving()));
  kick();
  return {
    studio,
    detach() {
      offBoard();
      offDip();
      offCut();
      offTier();
      offTheme();
      offThrow();
      offLift();
      offTurn();
      setStanding(false);
      studio.dispose();
    },
  };
}

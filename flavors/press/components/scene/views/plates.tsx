import { ITEM, VIEW, VIEW_EVENT } from "@/flavors/press/lib/scene/views";
import { BoxGeometry, Group, Mesh } from "three";

import { kick, motionOn } from "@/lib/scene/clock";
import { clamp01 } from "@/lib/scene/math";
import { sceneStore } from "@/lib/scene/store";

import {
  createDamp,
  hoveredKey,
  inks,
  pageProgress,
  PressView,
  type Fit,
  type ViewWorld,
} from "./kit";

const FIT: Fit = {
  width: 2.4,
  height: 1.7,
  aim: [0, 0, 0],
  from: [0.9, 0.45, 1],
  fov: 24,
};
/** How far apart the plates hang before the section is read. */
const SPACE = 0.55;
const PULL = 0.35;

/**
 * The exploded progressive proof on the project's proof: P1, P2 and the
 * composite as three thin plates, apart until the section is read (the
 * page's `[data-scene-section]`), then in register. Choosing a plate in the
 * selector, or pointing at its inks, pulls that plate forward out of the
 * stack; P1 + P2 and the stamp seat them all. With motion off they sit in
 * register.
 */
function createPlates(): ViewWorld {
  const m = inks();
  const plate = new BoxGeometry(1.6, 1.1, 0.03);
  const p1 = new Mesh(plate, m.pink);
  const p2 = new Mesh(plate, m.blue);
  const proof = new Mesh(plate, m.sheet);
  const root = new Group();
  root.add(proof, p2, p1);
  const progress = pageProgress();
  const d = createDamp({ space: SPACE, p1: 0, p2: 0 });
  let chosen = "both";
  const choose = (e: Event) => {
    if (e instanceof CustomEvent && typeof e.detail === "string") {
      chosen = e.detail;
      kick();
    }
  };
  return {
    root,
    attach() {
      addEventListener(VIEW_EVENT.plate, choose);
      return () => removeEventListener(VIEW_EVENT.plate, choose);
    },
    frame(delta) {
      const live = motionOn();
      const key =
        hoveredKey(sceneStore.getState().hovered, ITEM.plate) ??
        (chosen === "p1" || chosen === "p2" ? chosen : null);
      // Read from a fifth of the way in, fully in register past two thirds.
      const read = clamp01((progress() - 0.2) / 0.45);
      d.to("space", live ? SPACE * (1 - read) : 0, 0.12, delta);
      d.to("p1", live && key === "p1" ? PULL : 0, 0.18, delta);
      d.to("p2", live && key === "p2" ? PULL : 0, 0.18, delta);
      p1.position.z = d.v.space + d.v.p1 + 0.035;
      p2.position.z = d.v.p2 + 0.0175;
      proof.position.z = -d.v.space;
      d.end();
    },
  };
}

export const Plates = () => (
  <PressView id={VIEW.plates} fit={FIT} create={createPlates} />
);

import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
} from "three";

import { kick, motionOn } from "@/lib/scene/clock";
import { sceneStore, type SceneState } from "@/lib/scene/store";

import {
  all,
  fitCamera,
  group,
  lights,
  standard,
  themed,
  type ViewObject,
} from "./kit";

type Tone = "on" | "late" | "off";
const ASPECTS: readonly Tone[] = ["on", "late", "off"];
const LENS_R = 0.3;

/**
 * /projects: a three-aspect signal head beside the legend. Pointing at a
 * departure lights the aspect for its status (green on time, yellow
 * delayed, red cancelled); at rest it shows green.
 */
export function createSignalHead(): ViewObject {
  const root = group();
  lights(root);
  const head = group();
  root.add(head);
  const plate = standard({ color: "#14191e", metalness: 0.4 });
  const back = new Mesh(new BoxGeometry(0.95, 2.35, 0.2), plate);
  const lensGeometry = new CylinderGeometry(LENS_R, LENS_R, 0.06, 28);
  lensGeometry.rotateX(Math.PI / 2);
  const lenses = new InstancedMesh(
    lensGeometry,
    new MeshBasicMaterial({ color: "#ffffff" }),
    3
  );
  const hoodGeometry = new CylinderGeometry(
    LENS_R + 0.07,
    LENS_R + 0.07,
    0.26,
    24,
    1,
    true,
    -Math.PI / 2,
    Math.PI
  );
  hoodGeometry.rotateX(Math.PI / 2);
  const hoods = new InstancedMesh(hoodGeometry, plate, 3);
  const m = new Matrix4();
  ASPECTS.forEach((_, i) => {
    const y = 0.72 - i * 0.72;
    lenses.setMatrixAt(i, m.makeTranslation(0, y, 0.12));
    hoods.setMatrixAt(i, m.makeTranslation(0, y, 0.24));
  });
  head.add(back, lenses, hoods);
  head.rotation.y = -0.4;
  const view = fitCamera(24);

  const lit: Record<Tone, Color> = {
    on: new Color("#00874e"),
    late: new Color("#ffc20e"),
    off: new Color("#d52b1e"),
  };
  const dark = new Color("#2a3036");
  const shown = ASPECTS.map(() => new Color(dark));
  const target = ASPECTS.map(() => new Color(dark));
  let tone: Tone = "on";

  const paint = () => {
    ASPECTS.forEach((aspect, i) => {
      const colour = aspect === tone ? lit[aspect] : dark;
      target[i]?.copy(colour).lerp(dark, aspect === tone ? 0 : 0.2);
    });
    kick();
  };
  const update = (state: SceneState) => {
    const id = state.hovered;
    const row = id?.startsWith("project:")
      ? document.querySelector<HTMLElement>(
          `[data-scene-item="${CSS.escape(id)}"][data-status-tone]`
        )
      : null;
    const next = row?.dataset.statusTone;
    const nextTone: Tone =
      next === "late" || next === "off" || next === "on" ? next : "on";
    if (nextTone === tone) return;
    tone = nextTone;
    paint();
  };

  return {
    root,
    camera: view.camera,
    frame(_delta, width, height) {
      view.fit(width, height, [1.3, 2.6]);
      let moving = false;
      shown.forEach((colour, i) => {
        const to = target[i];
        if (!to) return;
        if (motionOn()) colour.lerp(to, 0.25);
        else colour.copy(to);
        const far =
          Math.abs(colour.r - to.r) +
          Math.abs(colour.g - to.g) +
          Math.abs(colour.b - to.b);
        if (far < 0.004) colour.copy(to);
        else moving = true;
        lenses.setColorAt(i, colour);
      });
      if (lenses.instanceColor) lenses.instanceColor.needsUpdate = true;
      return moving;
    },
    bind() {
      paint();
      update(sceneStore.getState());
      return all(
        sceneStore.subscribe(update),
        themed((token) => {
          lit.on.set(token("--color-line-4"));
          lit.off.set(token("--color-line-1"));
          lit.late.set(token("--color-signal"));
          paint();
        })
      );
    },
  };
}

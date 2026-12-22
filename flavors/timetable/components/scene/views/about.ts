import { BoxGeometry, Matrix4, Mesh } from "three";

import { kick } from "@/lib/scene/clock";

import { glyphGeometry, glyphMaterial } from "./glyphs";
import {
  all,
  bindDrag,
  fitCamera,
  group,
  lights,
  spring0,
  standard,
  step,
  themed,
  type ViewObject,
} from "./kit";

/** The station guide's four sections, one pylon face each, in page order. */
const FACES: readonly string[] = ["guide", "facilities", "history", "desk"];
const PYLON = { w: 1, h: 2.4 };

/**
 * /about: a four-faced wayfinding pylon beside "About this station". Each
 * face carries its platform plate (4A to 4D, printed from the flap atlas);
 * scrolling turns it to the section in view, and a drag spins it on a
 * spring back to that face.
 */
export function createPylon(host: HTMLElement): ViewObject {
  const root = group();
  lights(root);
  const enamel = standard({ color: "#14191e", metalness: 0.35 });
  const body = new Mesh(new BoxGeometry(PYLON.w, PYLON.h, PYLON.w), enamel);
  const plates = new Mesh(
    glyphGeometry(
      FACES.map((_, i) => ({
        text: `4${"ABCD"[i] ?? ""}`,
        w: 0.3,
        h: 0.45,
        yellow: i === 0,
        matrix: new Matrix4()
          .makeRotationY((i * Math.PI) / 2)
          .multiply(new Matrix4().makeTranslation(0, 0.6, PYLON.w / 2 + 0.004)),
      }))
    ),
    glyphMaterial()
  );
  const bandMaterial = standard({ color: "#ffc20e", roughness: 0.4 });
  const band = new Mesh(
    new BoxGeometry(PYLON.w + 0.02, 0.08, PYLON.w + 0.02),
    bandMaterial
  );
  band.position.y = PYLON.h / 2 - 0.12;
  const pylon = group(body, plates, band);
  root.add(pylon);
  const view = fitCamera(22);

  const yaw = spring0();
  let drag = 0;
  let face = 0;
  const sectionInView = () => {
    let at = 0;
    FACES.forEach((id, i) => {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top < innerHeight * 0.5) at = i;
    });
    return at;
  };

  return {
    root,
    camera: view.camera,
    frame(_delta, width, height) {
      view.fit(width, height, [1.6, PYLON.h + 0.3], [0, 0, 0], [0.5, 0.3, 1]);
      face = sectionInView();
      const moving = step(
        yaw,
        (-face * Math.PI) / 2 + drag,
        drag ? 0.2 : 0.06,
        0.85
      );
      pylon.rotation.y = yaw.x;
      return moving;
    },
    bind() {
      return all(
        bindDrag(host, {
          move: (d) => (drag = d.dx * 0.012),
          end: () => (drag = 0),
        }),
        themed((token) => {
          bandMaterial.color.set(token("--color-signal"));
          // Housing enamel: a shade lighter at night, off the dark ground.
          enamel.color.set(token("--color-housing"));
          kick();
        })
      );
    },
  };
}

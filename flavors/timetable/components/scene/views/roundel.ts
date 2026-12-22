import {
  BufferGeometry,
  CylinderGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  RingGeometry,
} from "three";

import { motionOn } from "@/lib/scene/clock";
import { sceneStore, type SceneState } from "@/lib/scene/store";

import { glyphGeometry, inkMaterial } from "./glyphs";
import {
  all,
  bindHover,
  fitCamera,
  group,
  lights,
  spring0,
  standard,
  step,
  themed,
  type ViewObject,
} from "./kit";

/**
 * /work: the active line's roundel, an enamel disc that hangs under the
 * docked indicator beside the line guides. When the guide in view changes
 * it turns over to show the new line's colour and the company's initial
 * (printed from the flap atlas, as the DOM badge prints it) on its other
 * face, inside a pressed ring; pointing at it spins it once.
 */
export function createRoundel(host: HTMLElement): ViewObject {
  const root = group();
  lights(root);
  const rim = standard({ color: "#14191e", metalness: 0.5 });
  const faces: readonly [MeshStandardMaterial, MeshStandardMaterial] = [
    new MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 }),
    new MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 }),
  ];
  const geometry = new CylinderGeometry(1, 1, 0.22, 48);
  // Caps face the camera: the front cap is +z, the back cap -z.
  geometry.rotateX(Math.PI / 2);
  const coin = new Mesh(geometry, [rim, faces[0], faces[1]]);
  // One face each: a pressed ring and the initial, in the badge's ink.
  const { material: ink, ink: inkColour } = inkMaterial("#ffffff");
  const ringMaterial = standard({ roughness: 0.4 });
  const initials = [0, 1].map((side) => {
    const mesh = new Mesh(new BufferGeometry(), ink);
    mesh.position.z = side === 0 ? 0.112 : -0.112;
    mesh.rotation.y = side === 0 ? 0 : Math.PI;
    return mesh;
  });
  const ringGeometry = new RingGeometry(0.8, 0.86, 48);
  const rings = [0, 1].map((side) => {
    const mesh = new Mesh(ringGeometry, ringMaterial);
    mesh.position.z = side === 0 ? 0.111 : -0.111;
    mesh.rotation.y = side === 0 ? 0 : Math.PI;
    return mesh;
  });
  const print = (side: number, letter: string) => {
    const mesh = initials[side];
    if (!mesh) return;
    mesh.geometry.dispose();
    mesh.geometry = glyphGeometry([
      { text: letter, w: 0.62, h: 0.93, matrix: new Matrix4() },
    ]);
  };
  const pivot = group(coin, ...initials, ...rings);
  root.add(pivot);
  const view = fitCamera(24);

  let colours: string[] = [];
  let line: number | null = null;
  /** Half turns so far; even shows face 0, odd face 1. */
  let turns = 0;
  const turn = spring0();
  const spin = spring0();

  const colourOf = (n: number | null) =>
    n ? (colours[n - 1] ?? "#39424a") : "#39424a";
  const update = (state: SceneState) => {
    const item = state.items.find((i) => i.id === state.active);
    const role = item?.id.startsWith("role:") ? item : undefined;
    const next = role?.line ?? null;
    if (next === line) return;
    line = next;
    // The board label opens with the company, as the badge's initial does.
    const letter = (role?.label ?? "").trim().charAt(0).toUpperCase();
    if (motionOn()) turns++;
    faces[turns % 2]?.color.set(colourOf(line));
    print(turns % 2, letter);
  };

  return {
    root,
    camera: view.camera,
    frame(_delta, width, height) {
      view.fit(width, height, [2.4, 2.4], [0, 0, 0], [0.25, 0.1, 1]);
      const turning = step(turn, turns * Math.PI, 0.07, 0.8);
      const spinning = step(spin, spin.x > 0 ? Math.PI * 2 : 0, 0.05, 0.86);
      if (!spinning && spin.x >= Math.PI * 2) spin.x = 0;
      pivot.rotation.y = turn.x + spin.x;
      return turning || spinning;
    },
    bind() {
      update(sceneStore.getState());
      return all(
        sceneStore.subscribe(update),
        bindHover(host, (inside) => {
          if (inside && spin.x === 0 && motionOn()) spin.x = 1e-3;
        }),
        themed((token) => {
          colours = Array.from({ length: 6 }, (_, i) =>
            token(`--color-line-${i + 1}`)
          );
          inkColour.set(token("--color-badge-ink"));
          ringMaterial.color.set(token("--color-badge-ink"));
          faces[turns % 2]?.color.set(colourOf(line));
        })
      );
    },
  };
}

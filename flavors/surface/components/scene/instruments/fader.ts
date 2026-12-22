import type { BenchOptions } from "@/flavors/surface/components/scene/bench";
import {
  createStage,
  ease,
  finish,
  mount,
  spring,
} from "@/flavors/surface/components/scene/workshop";
import type {
  Mounted,
  Part,
  Sprung,
} from "@/flavors/surface/components/scene/workshop";
import {
  BoxGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Shape,
} from "three";

/**
 * A long-throw fader: a slot milled into the plate and a cap riding in it,
 * seen from a little below the desk's edge so its grip and index line read
 * in profile. `to(fraction)` moves it (0 bottom, 1 top) on the detent
 * spring; a press sinks the cap and a hover leans it. The value belongs to
 * the native range input over it.
 */
export type Fader = Mounted & {
  to: (fraction: number) => void;
  press: (down: boolean) => void;
  lean: (x: number) => void;
};

/** Cap size in px: wide enough for a thumb, short enough for a long throw. */
export const CAP = { w: 40, h: 24, d: 16 };
/** Space kept clear above and below the cap's travel. */
export const END = CAP.h / 2 + 6;

/** The cap's centre for `fraction` (0 to 1) in a slot `height` px tall, from the slot's centre, y up. */
export function capY(fraction: number, height: number): number {
  const travel = Math.max(0, height - END * 2);
  const f = Math.min(Math.max(fraction, 0), 1);
  return -travel / 2 + f * travel;
}

let shapes: {
  cap: ExtrudeGeometry;
  groove: BoxGeometry;
  slot: BoxGeometry;
} | null = null;

function geometry() {
  if (shapes) return shapes;
  const { w, h } = CAP;
  const r = 3;
  const outline = new Shape();
  outline.moveTo(-w / 2 + r, -h / 2);
  outline.lineTo(w / 2 - r, -h / 2);
  outline.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  outline.lineTo(w / 2, h / 2 - r);
  outline.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  outline.lineTo(-w / 2 + r, h / 2);
  outline.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  outline.lineTo(-w / 2, -h / 2 + r);
  outline.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const cap = new ExtrudeGeometry(outline, {
    depth: CAP.d - 3,
    bevelEnabled: true,
    bevelThickness: 2.5,
    bevelSize: 2,
    bevelSegments: 3,
    curveSegments: 4,
  });
  shapes = {
    cap,
    // One grip groove across the cap's top; instanced.
    groove: new BoxGeometry(w - 8, 1.1, 1.2),
    slot: new BoxGeometry(5, 1, 4),
  };
  return shapes;
}

type FaderPart = Part & { goal: number; down: boolean; tilt: number };

function createFader(fraction: number): FaderPart {
  const stage = createStage();
  const { cap, groove, slot } = geometry();
  const body = new MeshStandardMaterial();
  const grip = new MeshStandardMaterial({ metalness: 0, roughness: 0.7 });
  const index = new MeshStandardMaterial({ metalness: 0, roughness: 0.5 });
  const recess = new MeshStandardMaterial({ metalness: 0, roughness: 0.9 });

  const rail = new Mesh(slot, recess);
  rail.position.z = -2;
  const car = new Group();
  car.add(new Mesh(cap, body));
  const grooves = new InstancedMesh(groove, grip, 5);
  const o = new Object3D();
  for (let i = 0; i < 5; i++) {
    o.position.set(0, (i - 2) * 3.6, CAP.d + 0.1);
    o.updateMatrix();
    grooves.setMatrixAt(i, o.matrix);
  }
  car.add(grooves);
  const line = new Mesh(new BoxGeometry(CAP.w - 2, 1.6, 0.8), index);
  line.position.z = CAP.d + 0.4;
  car.add(line);
  stage.root.add(rail, car);
  // Seen from just below the desk's edge, so the cap's front face shows.
  stage.root.rotation.x = -0.42;

  const y: Sprung = { x: 0, v: 0 };
  const sink = { x: 0 };
  const lean = { x: 0 };
  let height = 0;

  const part: FaderPart = {
    stage,
    goal: fraction,
    down: false,
    tilt: 0,
    paint() {
      finish(body, "bakelite");
      finish(grip, "anodised");
      index.color.set(0xf1eee6);
      recess.color.set(0x050505);
    },
    resize(_w, h) {
      height = h;
      rail.scale.y = Math.max(1, h - 16);
      y.x = capY(part.goal, h);
      y.v = 0;
    },
    step(dt) {
      let moving = spring(y, capY(part.goal, height), dt);
      if (ease(sink, part.down ? 2.5 : 0, 26, dt)) moving = true;
      if (ease(lean, part.tilt * 0.12, 12, dt)) moving = true;
      car.position.set(0, y.x, -sink.x);
      car.rotation.y = lean.x;
      return moving;
    },
  };
  return part;
}

const faders = new Map<string, FaderPart>();

/** A fader; the same `key` is one fader that keeps its position across pages. */
export function attachFader(
  host: HTMLElement,
  options: BenchOptions,
  key: string,
  fraction: number
): Fader {
  let part = faders.get(key);
  if (!part) {
    part = createFader(fraction);
    faders.set(key, part);
  }
  const fader = part;
  fader.goal = fraction;
  const mounted = mount(host, fader, options);
  return {
    ...mounted,
    to(next) {
      if (fader.goal === next) return;
      fader.goal = next;
      mounted.kick();
    },
    press(down) {
      if (fader.down === down) return;
      fader.down = down;
      mounted.kick();
    },
    lean(x) {
      if (fader.tilt === x) return;
      fader.tilt = x;
      mounted.kick();
    },
  };
}

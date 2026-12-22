import type { BenchOptions } from "@/flavors/surface/components/scene/bench";
import {
  black,
  createStage,
  ease,
  finish,
  mount,
  spring,
  turned,
} from "@/flavors/surface/components/scene/workshop";
import type {
  Mounted,
  Part,
  Sprung,
} from "@/flavors/surface/components/scene/workshop";
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
} from "three";

/**
 * A jog wheel, as on a tape machine's transport: a weighted anodised
 * platter with a rubber rim, a machined chrome centre cap and a finger
 * dimple cut into it. `turn(degrees)` sets its
 * angle (the reading position it scrubs), on the detent spring; a press
 * sinks it. Its value belongs to the native range input under it.
 */
export type Jog = Mounted & {
  turn: (degrees: number) => void;
  press: (down: boolean) => void;
};

const DEG = Math.PI / 180;
const RIBS = 72;

let shapes: {
  platter: ReturnType<typeof turned>;
  rim: ReturnType<typeof turned>;
  dimple: ReturnType<typeof turned>;
  hub: ReturnType<typeof turned>;
  rib: BoxGeometry;
} | null = null;

function geometry() {
  if (shapes) return shapes;
  shapes = {
    // Unit radius; the stage scales it to the slot.
    platter: turned(
      [
        [0, 0.2],
        [0.7, 0.2],
        [0.76, 0.19],
        [0.8, 0.16],
      ],
      64
    ),
    rim: turned(
      [
        [0.79, 0.22],
        [0.94, 0.22],
        [0.98, 0.18],
        [1, 0.06],
        [0.99, 0],
      ],
      72
    ),
    // The machined centre cap, turned like the knob's face.
    hub: turned(
      [
        [0, 0.29],
        [0.56, 0.29],
        [0.6, 0.275],
        [0.62, 0.2],
      ],
      64
    ),
    // A shallow dish cut into the cap: its floor sits under the cap's face.
    dimple: turned(
      [
        [0, 0.27],
        [0.08, 0.275],
        [0.11, 0.29],
        [0.125, 0.3],
      ],
      24
    ),
    rib: new BoxGeometry(0.03, 0.05, 0.16),
  };
  return shapes;
}

type JogPart = Part & { goal: number; down: boolean };

function createJog(angle: number): JogPart {
  const stage = createStage();
  const { platter, rim, dimple, hub, rib } = geometry();
  const metal = new MeshStandardMaterial({ roughness: 0.35 });
  const cap = new MeshStandardMaterial();
  const rubber = new MeshStandardMaterial({ metalness: 0, roughness: 0.8 });
  const wheel = new Group();
  wheel.add(new Mesh(platter, metal), new Mesh(rim, rubber));
  const ribs = new InstancedMesh(rib, rubber, RIBS);
  const o = new Object3D();
  for (let i = 0; i < RIBS; i++) {
    const t = (i / RIBS) * Math.PI * 2;
    o.position.set(Math.sin(t) * 0.87, Math.cos(t) * 0.87, 0.24);
    o.rotation.z = -t;
    o.updateMatrix();
    ribs.setMatrixAt(i, o.matrix);
  }
  wheel.add(ribs);
  wheel.add(new Mesh(hub, cap));
  const finger = new Mesh(dimple, metal);
  finger.position.set(0, 0.48, 0);
  wheel.add(finger);
  stage.root.add(wheel);
  // The desk tilts away a little, like a transport panel.
  stage.root.rotation.x = -0.3;

  const shown: Sprung = { x: angle, v: 0 };
  const sink = { x: 0 };

  const part: JogPart = {
    stage,
    goal: angle,
    down: false,
    paint() {
      // A dark anodised platter, satin rather than mirror: a flat chrome face
      // only reflected the room and read as a white disc.
      metal.color.set(black() ? 0x242422 : 0x3a3936);
      metal.metalness = 0.7;
      metal.roughness = 0.42;
      finish(rubber, "bakelite");
      // Bead-blasted aluminium: a polished flat cap faces the room's lights
      // head on and read as a white disc, so it is mostly diffuse.
      cap.color.set(black() ? 0x5a5854 : 0x85827c);
      cap.metalness = 0.35;
      cap.roughness = 0.55;
    },
    resize(w, h) {
      stage.root.scale.setScalar((Math.min(w, h) / 2) * 0.92);
    },
    step(dt) {
      let moving = spring(shown, part.goal, dt);
      if (ease(sink, part.down ? 0.035 : 0, 26, dt)) moving = true;
      wheel.rotation.z = -shown.x * DEG;
      wheel.position.z = -sink.x;
      return moving;
    },
  };
  return part;
}

let jog: JogPart | null = null;

/** The transport's jog wheel: one per session, so it keeps its angle across project pages. */
export function attachJog(
  host: HTMLElement,
  options: BenchOptions,
  angle: number
): Jog {
  const part = (jog ??= createJog(angle));
  part.goal = angle;
  const mounted = mount(host, part, options);
  return {
    ...mounted,
    turn(degrees) {
      if (part.goal === degrees) return;
      part.goal = degrees;
      mounted.kick();
    },
    press(down) {
      if (part.down === down) return;
      part.down = down;
      mounted.kick();
    },
  };
}

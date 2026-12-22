import type { BenchOptions } from "@/flavors/surface/components/scene/bench";
import {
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
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from "three";

import { createCable } from "./cable";

/**
 * The rear panel's patch field: a jack for every skill and one Bus jack.
 * One cable runs from the Bus; patching a skill swings its plug, on the
 * detent spring, into that skill's jack, and the cable sags between them on
 * a catenary. Unpatched, the plug hangs under the Bus. Jack positions come
 * from the DOM (the real buttons), in px from the slot's top-left corner.
 */
export type PatchField = Mounted & {
  /** The jacks' and the Bus's centres, in px from the slot's top-left. */
  place: (
    jacks: readonly { x: number; y: number }[],
    bus: { x: number; y: number }
  ) => void;
  /** Patch the cable into jack `i`, or `null` to hang it up. */
  patch: (i: number | null) => void;
};

const JACK = 9;
const PLUG = 6;
const DEG = Math.PI / 180;

let shapes: {
  jack: ReturnType<typeof turned>;
  plug: ReturnType<typeof turned>;
} | null = null;

function geometry() {
  if (shapes) return shapes;
  shapes = {
    jack: turned(
      [
        [0.42, -0.3],
        [0.42, 0.22],
        [0.56, 0.3],
        [0.92, 0.3],
        [1, 0.18],
        [1.02, 0],
      ],
      24
    ),
    plug: turned(
      [
        [0.001, 2.4],
        [0.28, 2.4],
        [0.5, 2.2],
        [0.66, 1.6],
        [0.62, 0.3],
        [0.34, 0.1],
        [0.34, -0.2],
        [0.001, -0.3],
      ],
      18
    ),
  };
  return shapes;
}

type FieldPart = Part & {
  jacks: { x: number; y: number }[];
  bus: { x: number; y: number };
  target: number | null;
  rebuild: () => void;
};

const MAX_JACKS = 64;

function createField(): FieldPart {
  const stage = createStage();
  const { jack, plug } = geometry();
  const chrome = new MeshStandardMaterial();
  const rubber = new MeshStandardMaterial({ metalness: 0, roughness: 0.55 });
  const sleeve = new MeshStandardMaterial({ roughness: 0.3 });
  const jacks = new InstancedMesh(jack, chrome, MAX_JACKS + 1);
  jacks.count = 0;
  const head = new Mesh(plug, sleeve);
  head.scale.setScalar(PLUG);
  const cable = createCable(rubber, { radius: 2.6, segments: 48 });
  stage.root.add(jacks, cable.mesh, head);

  const o = new Object3D();
  const x: Sprung = { x: 0, v: 0 };
  const y: Sprung = { x: 0, v: 0 };
  const lift = { x: 10 };
  const hang = { x: -80 };
  const back = new Vector3();
  const dir = new Vector3();
  const drawn = [NaN, NaN, NaN, NaN];
  const moved = (i: number, v: number) =>
    !(Math.abs(v - (drawn[i] ?? NaN)) < 0.01);

  // Slot px (top-left origin, y down) to stage units (centre origin, y up).
  const sx = (px: number) => px - part.stage.size.w / 2;
  const sy = (py: number) => part.stage.size.h / 2 - py;
  const goal = () => {
    const at = part.target === null ? null : part.jacks[part.target];
    return at
      ? { x: sx(at.x), y: sy(at.y) }
      : { x: sx(part.bus.x) + 18, y: sy(part.bus.y) - 46 };
  };

  const part: FieldPart = {
    stage,
    jacks: [],
    bus: { x: 0, y: 0 },
    target: null,
    paint() {
      finish(chrome, "chrome");
      finish(rubber, "bakelite");
      finish(sleeve, "chrome");
    },
    rebuild() {
      const all = [...part.jacks, part.bus];
      jacks.count = Math.min(all.length, MAX_JACKS + 1);
      for (let i = 0; i < jacks.count; i++) {
        const at = all[i];
        if (!at) continue;
        o.position.set(sx(at.x), sy(at.y), 0);
        o.scale.setScalar(JACK);
        o.updateMatrix();
        jacks.setMatrixAt(i, o.matrix);
      }
      jacks.instanceMatrix.needsUpdate = true;
      const g = goal();
      x.x = g.x;
      y.x = g.y;
      x.v = y.v = 0;
      drawn[0] = NaN;
    },
    resize() {
      part.rebuild();
    },
    step(dt) {
      const g = goal();
      let moving = spring(x, g.x, dt);
      if (spring(y, g.y, dt)) moving = true;
      const seated = part.target !== null;
      // In flight the plug lifts off the panel; seated it sits flush.
      const far = Math.hypot(x.x - g.x, y.x - g.y);
      if (ease(lift, seated ? Math.min(24, far * 0.25) : 10, 16, dt))
        moving = true;
      if (ease(hang, seated ? 0 : -80, 12, dt)) moving = true;
      head.position.set(x.x, y.x, lift.x);
      head.rotation.set(hang.x * DEG, 0, 0);
      if (
        moved(0, x.x) ||
        moved(1, y.x) ||
        moved(2, lift.x) ||
        moved(3, hang.x)
      ) {
        drawn[0] = x.x;
        drawn[1] = y.x;
        drawn[2] = lift.x;
        drawn[3] = hang.x;
        const a = hang.x * DEG;
        back
          .set(0, -2.4 * PLUG * Math.sin(a), 2.4 * PLUG * Math.cos(a))
          .add(head.position);
        dir.set(0, -Math.sin(a), Math.cos(a));
        const [out, lead, low, tail, end] = cable.points;
        if (out && lead && low && tail && end) {
          out.set(sx(part.bus.x), sy(part.bus.y), 2);
          const span = Math.hypot(back.x - out.x, back.y - out.y);
          lead.set(out.x, out.y - 4, 14);
          low.set(
            (out.x + back.x) / 2,
            Math.min(out.y, back.y) - (16 + span * 0.16),
            20
          );
          tail.copy(back).addScaledVector(dir, 8);
          end.copy(back);
          cable.update();
        }
      }
      return moving;
    },
  };
  return part;
}

let field: FieldPart | null = null;

/** The rear panel's patch field; one per session, so it remembers its patch. */
export function attachPatchField(
  host: HTMLElement,
  options: BenchOptions
): PatchField {
  const part = (field ??= createField());
  const mounted = mount(host, part, options);
  return {
    ...mounted,
    place(jacks, bus) {
      part.jacks = jacks.map((j) => ({ x: j.x, y: j.y }));
      part.bus = { x: bus.x, y: bus.y };
      part.rebuild();
      mounted.kick();
    },
    patch(i) {
      if (part.target === i) return;
      part.target = i;
      mounted.kick();
    },
  };
}

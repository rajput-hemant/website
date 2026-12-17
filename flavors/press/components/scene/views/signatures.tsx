import { VIEW, VIEW_EVENT } from "@/flavors/press/lib/scene/views";
import { BoxGeometry, Color, InstancedMesh, Object3D } from "three";

import { kick, motionOn } from "@/lib/scene/clock";
import { clamp } from "@/lib/scene/math";
import { sceneStore } from "@/lib/scene/store";

import {
  createDamp,
  hoveredKey,
  inkColour,
  PressView,
  readData,
  themed,
  visibleSize,
  whiteMaterial,
  type Fit,
  type ViewWorld,
} from "./kit";

const FIT: Fit = { width: 0, height: 1.3, aim: [0, 0.45, 0], fov: 22 };
/** A folded signature: thin, standing, the fold toward the viewer. */
const SIG_W = 0.16;
const SIG_H = 0.9;
const LIFT = 0.15;

/** Open on the sheet the signatures lie spread and face up; folded they stand gathered. */
const OPEN_TURN = -1.15;
const GATHERED_TURN = -0.35;

const folded = () =>
  document.querySelector("[data-imposition][data-folded]") !== null;

const dummy = new Object3D();
const mixed = new Color();

/**
 * The signatures by the imposed sheet: one per project, featured ones
 * solid (the two plates overprinted), the rest in tint, as on the control
 * strip. While the sheet lies imposed they lie spread and face up; "Fold
 * the sheet" gathers them into a book block, and unfolding spreads them
 * again. Pointing at a project's page lifts its signature; with motion off
 * the pose jumps and the pointed-at one is marked in ink instead.
 */
function createSignatures(el: HTMLElement | null): ViewWorld {
  const { sigs } = readData<typeof VIEW.signatures>(el, { sigs: [] });
  const mesh = new InstancedMesh(
    new BoxGeometry(SIG_W, SIG_H, 0.7).translate(0, SIG_H / 2, 0),
    whiteMaterial(0.9),
    Math.max(1, sigs.length)
  );
  mesh.count = sigs.length;
  const lift = createDamp(Object.fromEntries(sigs.map((s) => [s.id, 0])));
  const gather = createDamp({ g: folded() ? 1 : 0 });
  let gathered = folded();
  const onFold = (e: Event) => {
    if (e instanceof CustomEvent && typeof e.detail === "boolean") {
      gathered = e.detail;
      kick();
    }
  };
  let mark: string | null = null;
  const colours = () => {
    mixed.copy(inkColour("pink")).multiply(inkColour("blue"));
    sigs.forEach((sig, i) => {
      mesh.setColorAt(
        i,
        sig.id === mark
          ? inkColour("ink")
          : sig.solid
            ? mixed
            : inkColour("shade")
      );
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  colours();

  return {
    root: mesh,
    frame(delta) {
      const key = hoveredKey(sceneStore.getState().hovered, "project");
      const live = motionOn();
      const { width } = visibleSize(el, FIT);
      gather.to("g", gathered ? 1 : 0, 0.22, delta);
      const g = gather.v.g;
      const gap = (width * 0.9) / Math.max(1, sigs.length) - SIG_W;
      const tight = SIG_W + clamp(gap, 0.01, 0.1);
      const spread = SIG_W + clamp(gap, 0.01, 0.42);
      const step = spread + (tight - spread) * g;
      const turn = OPEN_TURN + (GATHERED_TURN - OPEN_TURN) * g;
      const x0 = -((sigs.length - 1) * step) / 2;
      sigs.forEach((sig, i) => {
        lift.to(sig.id, live && sig.id === key ? LIFT : 0, 0.18, delta);
        dummy.position.set(x0 + i * step, lift.v[sig.id] ?? 0, 0);
        dummy.rotation.set(0, turn, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      const next = live ? null : key;
      if (next !== mark) {
        mark = next;
        colours();
      }
      lift.end();
      gather.end();
    },
    attach() {
      addEventListener(VIEW_EVENT.fold, onFold);
      const off = themed(colours);
      return () => {
        removeEventListener(VIEW_EVENT.fold, onFold);
        off();
      };
    },
  };
}

export const Signatures = () => (
  <PressView id={VIEW.signatures} fit={FIT} create={createSignatures} />
);

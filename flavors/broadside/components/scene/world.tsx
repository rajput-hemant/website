import * as React from "react";
import {
  coverPlate,
  litPlate,
  parsePlates,
  type Plate,
} from "@/flavors/broadside/lib/plates";
import { drift, driftLean } from "@/flavors/broadside/lib/scene/drift";
import {
  createSheetMotion,
  type MotionInput,
} from "@/flavors/broadside/lib/scene/motion";
import { poseFor, type Pose } from "@/flavors/broadside/lib/scene/poses";
import {
  approach,
  SHEET_H,
  SHEET_W,
} from "@/flavors/broadside/lib/scene/sheet";
import { voices } from "@/flavors/broadside/lib/sound/voices";
import { useFrame } from "@react-three/fiber";
import {
  DirectionalLight,
  Group,
  HemisphereLight,
  PerspectiveCamera,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { input, sceneStore } from "@/lib/scene/store";
import { isSoundOn, playVoice } from "@/lib/sound";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { createPlateTexture, readPlateColors } from "./plate-texture";
import { createSheetMesh } from "./sheet-mesh";

const FOV = 30;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
/** Past this ruffle the printed plate is swapped, at the crest, where the paper hides the change. */
const SWAP_AT = 0.72;
/** Shown when a page carries no plates at all (it never should). */
const BLANK = coverPlate("", "");

/** Backs the camera off until the whole sheet, and a margin for its lean, fits the slot. */
function frameCamera(
  camera: PerspectiveCamera,
  width: number,
  height: number,
  pose: Pose
) {
  const aspect = width / Math.max(1, height);
  const halfH = SHEET_H / 2 / pose.fill;
  const halfW = (SHEET_W / 2 / pose.fill) * 1.22;
  const distance = Math.max(halfH / TAN, halfW / (TAN * aspect));
  if (
    camera.fov === FOV &&
    camera.aspect === aspect &&
    camera.position.z === distance
  ) {
    return;
  }
  camera.fov = FOV;
  camera.aspect = aspect;
  camera.position.set(0, 0.04, distance);
  camera.lookAt(0, 0.04, 0);
  camera.updateProjectionMatrix();
}

const samePlate = (a: Plate, b: Plate) =>
  a.slug === b.slug && a.title === b.title;

function createWorld() {
  const root = new Group();
  const rig = new Group();
  root.add(rig);

  const face = createPlateTexture();
  const sheet = createSheetMesh(face.texture);
  rig.add(sheet.group);

  const hemi = new HemisphereLight(0xffffff, 0x8a8a80, 1.05);
  const sun = new DirectionalLight(0xffffff, 2.1);
  sun.position.set(-2.2, 1.8, 2.4);
  root.add(hemi, sun);

  const paint = () =>
    sheet.paint({
      back: tokenColor("--color-scene-back", "#dedcd0"),
      shade: tokenColor("--color-scene-shade", "#2a2c24"),
    });
  paint();

  // The slot's plates are read again only when the page (or its resting plate) changes.
  let plates: Plate[] = [];
  let platesStale = true;
  const readPlates = () => {
    platesStale = false;
    const slot = document.querySelector<HTMLElement>("[data-scene-plates]");
    plates = parsePlates(slot?.dataset.scenePlates);
  };

  const motion = createSheetMotion(poseFor(sceneStore.getState().route));
  const move: MotionInput = {
    live: false,
    dt: 0,
    dy: 0,
    pose: poseFor(sceneStore.getState().route),
    pointer: null,
    ruffleTarget: 0,
  };
  let pending: Plate | null = null;
  let lastY = window.scrollY;
  // The index's travelling plate leans against its own travel and curls with it.
  const lean = { value: 0 };
  const tip = { value: 0 };

  /** Queues `want` for the next crest of a ruffle; the leaf sounds once per new plate. */
  const swapTo = (want: Plate) => {
    if (pending && samePlate(pending, want)) return;
    pending = want;
    move.ruffleTarget = 1;
    if (isSoundOn()) playVoice(voices.leaf);
  };

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number
  ) {
    const live = motionOn();
    const { route, board, hovered } = sceneStore.getState();
    const pose = poseFor(route);
    if (platesStale) readPlates();
    const want = litPlate(plates, board, hovered) ?? BLANK;
    const y = window.scrollY;

    const shown = face.shown;
    if (!shown) face.print(want);
    else if (samePlate(want, shown)) {
      // Pointed away before the crest: settle back without printing.
      pending = null;
      move.ruffleTarget = 0;
    } else if (live) swapTo(want);
    else face.print(want);
    if (!live) {
      pending = null;
      move.ruffleTarget = 0;
    }

    move.live = live;
    move.dt = Math.min(delta, 1 / 20);
    move.dy = y - lastY;
    move.pose = pose;
    move.pointer = live && input.inside ? input : null;
    lastY = y;
    let busy = motion.step(move);
    if (pending && motion.ruffle >= SWAP_AT) {
      face.print(pending);
      pending = null;
      move.ruffleTarget = 0;
      busy = true;
    }

    busy = approach(lean, live ? driftLean(drift.vx) : 0, 0.2, move.dt) || busy;
    busy = approach(tip, live ? driftLean(drift.vy) : 0, 0.2, move.dt) || busy;
    motion.bend.twist += lean.value * 0.5;
    motion.bend.curl += Math.abs(lean.value) * 0.8;
    sheet.bend(motion.bend);
    rig.rotation.set(
      -motion.pitch + tip.value * 0.6,
      motion.yaw - lean.value,
      motion.roll + lean.value * 0.4
    );
    frameCamera(camera, width, height, pose);
    settle(busy);
  }

  /** Listens to the theme, the fonts and the store while mounted; returns the release. */
  function attach() {
    let attached = true;
    void document.fonts.ready.then(() => {
      if (!attached) return;
      face.reprint();
      kick();
    });
    const offTheme = watchTheme(() => {
      paint();
      face.reprint(readPlateColors());
      kick();
    });
    const offStore = sceneStore.subscribe((s, prev) => {
      if (s.route !== prev.route || s.board !== prev.board) platesStale = true;
      if (s.hovered !== prev.hovered || s.board !== prev.board) kick(8);
    });
    platesStale = true;
    drift.wake = () => kick();
    return () => {
      attached = false;
      drift.wake = null;
      offTheme();
      offStore();
    };
  }

  return {
    root,
    frame,
    attach,
    dispose() {
      sheet.dispose();
      face.dispose();
    },
  };
}

/** The broadside: one sheet of paper that prints the plate you point at and bends to your scroll. */
export function World() {
  const [w] = React.useState(createWorld);
  React.useEffect(() => {
    const detach = w.attach();
    return () => {
      detach();
      // three uploads a disposed resource again on its next use, so a remount reuses the world.
      w.dispose();
    };
  }, [w]);
  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      w.frame(state.camera, state.size.width, state.size.height, delta);
    }
  });
  return (
    <>
      <primitive object={w.root} />
      <SceneMonitor />
    </>
  );
}

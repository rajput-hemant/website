import * as React from "react";
import {
  coverPlate,
  litPlate,
  parsePlates,
  type Plate,
} from "@/flavors/broadside/lib/plates";
import { PLATE_H, PLATE_W } from "@/flavors/broadside/lib/scene/plate-layout";
import { poseFor } from "@/flavors/broadside/lib/scene/poses";
import {
  approach,
  bendForScroll,
  bendPoint,
  SHEET_H,
  SHEET_W,
  type Bend,
} from "@/flavors/broadside/lib/scene/sheet";
import { voices } from "@/flavors/broadside/lib/sound/voices";
import { useFrame } from "@react-three/fiber";
import {
  BackSide,
  CanvasTexture,
  DirectionalLight,
  FrontSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { input, sceneStore } from "@/lib/scene/store";
import { isSoundOn, playVoice } from "@/lib/sound";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { drawPlate, plateFonts, type PlateColors } from "./draw-plate";

const FOV = 30;
const SEG_X = 20;
const SEG_Y = 28;
/** Past this ruffle the printed plate is swapped, at the crest, where the paper hides the change. */
const SWAP_AT = 0.72;

/** A soft round shadow, as an alpha texture. */
function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const gradient = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    gradient.addColorStop(0, "rgba(0,0,0,0.9)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.35)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

function createWorld() {
  const root = new Group();
  const rig = new Group();
  root.add(rig);

  const geometry = new PlaneGeometry(SHEET_W, SHEET_H, SEG_X, SEG_Y);
  const position = geometry.getAttribute("position");
  const count = position.count;
  const xs = new Float32Array(count);
  const ys = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    xs[i] = position.getX(i);
    ys[i] = position.getY(i);
  }

  const plate = document.createElement("canvas");
  plate.width = PLATE_W;
  plate.height = PLATE_H;
  const ctx = plate.getContext("2d");
  const texture = new CanvasTexture(plate);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  const front = new MeshStandardMaterial({
    map: texture,
    roughness: 0.92,
    metalness: 0,
    side: FrontSide,
  });
  const back = new MeshStandardMaterial({
    roughness: 0.95,
    metalness: 0,
    side: BackSide,
  });
  const sheet = new Mesh(geometry, front);
  const reverse = new Mesh(geometry, back);
  rig.add(sheet, reverse);

  const shade = shadowTexture();
  const shadowMaterial = new MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
    opacity: 0.42,
  });
  const shadow = new Mesh(new PlaneGeometry(1.3, 1.72), shadowMaterial);
  shadow.position.set(0.06, -0.12, -0.14);
  rig.add(shadow);

  const hemi = new HemisphereLight(0xffffff, 0x8a8a80, 1.05);
  const sun = new DirectionalLight(0xffffff, 2.1);
  sun.position.set(-2.2, 1.8, 2.4);
  root.add(hemi, sun);

  let colors: PlateColors = {
    paper: "#fff",
    ink: "#000",
    signal: "#cf0",
    onSignal: "#000",
  };
  const readColors = () => {
    colors = {
      paper: tokenColor("--color-scene-paper", "#f8f6ee"),
      ink: tokenColor("--color-scene-ink", "#0c0d0b"),
      signal: tokenColor("--color-scene-signal", "#c9f23a"),
      onSignal: tokenColor("--color-on-signal", "#0c0d0b"),
    };
    back.color.set(tokenColor("--color-scene-back", "#dedcd0"));
    shadowMaterial.color.set(tokenColor("--color-scene-shade", "#2a2c24"));
  };
  readColors();

  let plates: Plate[] = [];
  let platesSource: string | null = null;
  const readPlates = () => {
    const slot = document.querySelector<HTMLElement>("[data-scene-plates]");
    const source = slot?.dataset.scenePlates ?? null;
    if (source === platesSource) return;
    platesSource = source;
    plates = parsePlates(source);
  };

  let shown: Plate | null = null;
  const print = (next: Plate) => {
    if (!ctx) return;
    drawPlate(ctx, next, colors, plateFonts());
    texture.needsUpdate = true;
    shown = next;
  };
  const reprint = () => {
    if (shown) print(shown);
    kick();
  };
  void document.fonts.ready.then(reprint);

  const offTheme = watchTheme(() => {
    readColors();
    reprint();
  });
  const offStore = sceneStore.subscribe((s, prev) => {
    if (s.hovered !== prev.hovered || s.board !== prev.board) kick(8);
  });

  const state = {
    yaw: { value: poseFor(sceneStore.getState().route).yaw },
    pitch: { value: poseFor(sceneStore.getState().route).pitch },
    curl: { value: poseFor(sceneStore.getState().route).curl },
    twist: { value: 0 },
    vel: { value: 0 },
    ruffle: { value: 0 },
  };
  let ruffleTarget = 0;
  let pending: Plate | null = null;
  let phase = 0;
  let lastY = window.scrollY;
  let drawn: Bend | null = null;
  let lastVoice = 0;

  const bendTo = (bend: Bend) => {
    for (let i = 0; i < count; i++) {
      const [x, y, z] = bendPoint(xs[i] ?? 0, ys[i] ?? 0, bend);
      position.setXYZ(i, x, y, z);
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    drawn = bend;
  };

  const same = (a: Bend, b: Bend) =>
    Math.abs(a.curl - b.curl) < 1e-4 &&
    Math.abs(a.twist - b.twist) < 1e-4 &&
    Math.abs(a.ruffle - b.ruffle) < 1e-4 &&
    Math.abs(a.phase - b.phase) < 1e-4;

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number
  ) {
    const live = motionOn();
    const dt = Math.min(delta, 1 / 20);
    const pose = poseFor(sceneStore.getState().route);
    readPlates();
    const { board, hovered } = sceneStore.getState();
    const want = litPlate(plates, board, hovered) ?? coverPlate("", "");

    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;

    let busy = false;
    if (!shown) print(want);
    else if (want.slug !== shown.slug || want.title !== shown.title) {
      if (live) {
        pending = want;
        ruffleTarget = 1;
        if (isSoundOn() && performance.now() - lastVoice > 160) {
          lastVoice = performance.now();
          playVoice(voices.leaf);
        }
      } else {
        print(want);
      }
    }

    const lean = live && input.inside;
    const target = {
      yaw: pose.yaw + (lean ? input.px * 0.16 : 0),
      pitch: pose.pitch + (lean ? -input.py * 0.08 : 0),
    };
    const scroll = bendForScroll(live ? state.vel.value : 0, pose.curl);

    if (live) {
      const norm = dy / Math.max(dt * 60, 0.5);
      busy = approach(state.vel, norm, 0.22, dt) || busy;
      if (Math.abs(state.vel.value) < 0.03 && dy === 0) state.vel.value = 0;
      busy = Math.abs(state.vel.value) > 0.03 || busy;
      busy = approach(state.yaw, target.yaw, 0.12, dt) || busy;
      busy = approach(state.pitch, target.pitch, 0.12, dt) || busy;
      busy = approach(state.curl, scroll.curl, 0.16, dt) || busy;
      busy = approach(state.twist, scroll.twist, 0.16, dt) || busy;
      busy = approach(state.ruffle, ruffleTarget, 0.2, dt) || busy;
      if (state.ruffle.value > 0.02) phase += dt * 14;
      if (pending && state.ruffle.value >= SWAP_AT) {
        print(pending);
        pending = null;
        ruffleTarget = 0;
        busy = true;
      }
    } else {
      state.vel.value = 0;
      state.yaw.value = pose.yaw;
      state.pitch.value = pose.pitch;
      state.curl.value = pose.curl;
      state.twist.value = 0;
      state.ruffle.value = 0;
      ruffleTarget = 0;
      pending = null;
    }

    const bend: Bend = {
      curl: state.curl.value,
      twist: state.twist.value,
      ruffle: state.ruffle.value * 0.1,
      phase,
    };
    if (!drawn || !same(drawn, bend)) bendTo(bend);
    rig.rotation.set(
      -state.pitch.value,
      state.yaw.value,
      state.ruffle.value * 0.04 * Math.sin(phase)
    );

    const aspect = width / Math.max(1, height);
    const tan = Math.tan(((FOV / 2) * Math.PI) / 180);
    const halfH = SHEET_H / 2 / pose.fill;
    const halfW = (SHEET_W / 2 / pose.fill) * 1.22;
    const distance = Math.max(halfH / tan, halfW / (tan * aspect));
    camera.fov = FOV;
    camera.aspect = aspect;
    camera.position.set(0, 0.04, distance);
    camera.lookAt(0, 0.04, 0);
    camera.updateProjectionMatrix();

    settle(busy);
  }

  return {
    root,
    frame,
    dispose() {
      offStore();
      offTheme();
      geometry.dispose();
      front.dispose();
      back.dispose();
      texture.dispose();
      shade.dispose();
      shadowMaterial.dispose();
      shadow.geometry.dispose();
    },
  };
}

/** The broadside: one sheet of paper that prints the plate you point at and bends to your scroll. */
export function World() {
  const [w] = React.useState(createWorld);
  React.useEffect(() => () => w.dispose(), [w]);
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

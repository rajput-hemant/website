import * as React from "react";
import { BEAT_MS, onBeat } from "@/flavors/calibre/lib/beat";
import { nearestJewel } from "@/flavors/calibre/lib/scene/pick";
import {
  bridgeOpen,
  BRIDGES,
  CLOSE_ZOOM,
  FRAME,
  LAYOUT,
  litJewel,
  LOUPE_PX,
  LOUPE_ZOOM,
  parseBoard,
  poseFor,
  settings,
  type Pose,
} from "@/flavors/calibre/lib/scene/poses";
import {
  BRIDGE_BARS,
  coveredWheels,
  WHEEL_ORDER,
} from "@/flavors/calibre/lib/scene/reveal";
import { touchLoupe } from "@/flavors/calibre/lib/scene/touch-loupe";
import {
  circleTouches,
  layTags,
  snapTowards,
  type LaidTag,
} from "@/flavors/calibre/lib/tags";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CubeTexture,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import type { Posable } from "@/lib/scene/inspect";
import { dampKey } from "@/lib/scene/math";
import { releaseGpu } from "@/lib/scene/release";
import { input, sceneStore, type SceneState } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

const FOV = 30;
/** Heights above the plate: the train, the bridges over it, the jewels on top. */
const PLATE_Z = 0;
const TRAIN_Z = 0.05;
const BRIDGE_Z = 0.1;
const TOP_Z = 0.16;
/** Escape wheel teeth: it turns one tooth every two beats. */
const ESCAPE_TEETH = 15;
/** The balance's swing either side of rest, radians. */
const AMPLITUDE = 1.1;
/**
 * A lifted bridge comes off towards the viewer and up the screen, a good
 * eighth of the window either way, tilted as if prised up at one end.
 */
const LIFT_OUT = 0.32;
const LIFT_UP = 0.3;
const TILT_END = 0.24;
const TILT_SIDE = 0.14;
/** The screws come out first: a rise, and a quarter turn on top of the turns out. */
const SCREW_OUT = 0.05;
const SCREW_TURNS = Math.PI * 2.5;
/** The share of the lift spent unscrewing before the bridge itself moves. */
const SCREW_SHARE = 0.3;
/** How brightly a revealed wheel glows. */
const REVEAL_GLOW = 0.9;

/** Eases 0..1 in and out. */
function ease(t: number) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}
/** How far a focused jewel is drawn towards the centre, and the camera in. */
const FOCUS_SHIFT = 0.55;
const FOCUS_ZOOM = 0.3;
/** How near, px, a click must land to a jewel to pick it. */
const PICK_REACH = 22;

/**
 * The mounted world's picker, for the scene root's click handler: the
 * session has one movement, so one picker. Null while none is mounted.
 */
export const picker: { at: ((x: number, y: number) => number) | null } = {
  at: null,
};

/** A wheel: a toothed rim with its crossing cut into spokes, extruded. */
function wheelGeometry(r: number, teeth: number, spokes: number) {
  const shape = new Shape();
  const root = r * 0.92;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.3) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.55) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.85) / teeth) * Math.PI * 2;
    const p = (a: number, rr: number): [number, number] => [
      Math.cos(a) * rr,
      Math.sin(a) * rr,
    ];
    const [x0, y0] = p(a0, root);
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(...p(a1, r));
    shape.lineTo(...p(a2, r));
    shape.lineTo(...p(a3, root));
  }
  shape.closePath();
  // Windows between the spokes, leaving a rim and a hub.
  const rim = root * 0.8;
  const hub = r * 0.2;
  for (let i = 0; i < spokes; i++) {
    const w = (Math.PI * 2) / spokes;
    const a0 = i * w + w * 0.14;
    const a1 = (i + 1) * w - w * 0.14;
    const hole = new Path();
    hole.absarc(0, 0, rim, a0, a1, false);
    hole.absarc(0, 0, hub, a1, a0, true);
    hole.closePath();
    shape.holes.push(hole);
  }
  return new ExtrudeGeometry(shape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 6,
  });
}

/** A bridge: a bar with round ends from one point to another, extruded. */
function bridgeGeometry(
  a: { x: number; y: number },
  b: { x: number; y: number },
  w: number
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ang = Math.atan2(dy, dx);
  const shape = new Shape();
  shape.absarc(a.x, a.y, w, ang + Math.PI / 2, ang + (Math.PI * 3) / 2, false);
  shape.absarc(b.x, b.y, w, ang - Math.PI / 2, ang + Math.PI / 2, false);
  shape.closePath();
  return new ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 16,
  });
}

/** A soft round shadow, dark in the middle and gone at the edge. */
function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  const texture = new CanvasTexture(canvas);
  return texture;
}

/** Perlage on the plate and Geneva stripes on the bridges: arcs and rects only, never text. */
function finishTexture(kind: "perlage" | "geneva") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 256, 256);
    if (kind === "perlage") {
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const cx = x * 32 + (y % 2) * 16 + 16;
          const cy = y * 32 + 16;
          const grad = g.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 20);
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(1, "#b8bcc2");
          g.fillStyle = grad;
          g.beginPath();
          g.arc(cx, cy, 19, 0, Math.PI * 2);
          g.fill();
        }
      }
    } else {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 ? "#e9ecef" : "#c9cdd2";
        g.fillRect(0, i * 16, 256, 16);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(kind === "perlage" ? 5 : 3, kind === "perlage" ? 5 : 3);
  return texture;
}

/**
 * A studio for the metal to reflect: six small canvases, a bright softbox
 * overhead and a warm bounce below, fading through grey walls. three.js
 * prefilters it once on first draw (no per-frame cost), and because the
 * pixels live in canvases it uploads again after `releaseGpu`.
 */
function studioTexture() {
  const SIZE = 32;
  const face = (top: string, bottom: string, box: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const g = canvas.getContext("2d");
    if (g) {
      const grad = g.createLinearGradient(0, 0, 0, SIZE);
      grad.addColorStop(0, top);
      grad.addColorStop(1, bottom);
      g.fillStyle = grad;
      g.fillRect(0, 0, SIZE, SIZE);
      if (box) {
        g.fillStyle = "#ffffff";
        g.fillRect(SIZE * 0.2, SIZE * 0.3, SIZE * 0.6, SIZE * 0.4);
      }
    }
    return canvas;
  };
  const wall = (box: boolean) => face("#f4f1ee", "#3a3532", box);
  // +x, -x, +y (overhead), -y (the bench), +z (towards the viewer), -z.
  const texture = new CubeTexture([
    wall(true),
    wall(false),
    face("#ffffff", "#f0ece8", true),
    face("#4a3a30", "#1b1512", false),
    wall(true),
    wall(false),
  ]);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Steps the inspect and poses its group; whether it still moves. */
type InspectFrame = (object: Posable, dt: number) => boolean;

/** Frames closer than this are driven by something continuous, not the beat. */
const DRIVEN_DT = 1 / 40;
/** How long the monitor stays on after the last driven frame, ms. */
const DRIVEN_HOLD_MS = 500;

export function createWorld(
  inspect: InspectFrame,
  onDriven: (driven: boolean) => void
) {
  const root = new Group();
  const hemi = new HemisphereLight(0xffffff, 0x000000, 1.2);
  const key = new DirectionalLight(0xffffff, 2.6);
  key.position.set(-2, 3, 4);
  // A warm rim from low right: at night it is what makes the gold train glow.
  const rim = new PointLight(0xffffff, 3, 0, 0);
  rim.position.set(2.2, -1.4, 1.6);
  root.add(hemi, key, rim);
  const studio = studioTexture();

  // The inspect turns and zooms this group; the route's pose turns the rig
  // in it. `shift` slides the whole movement so a focused jewel comes in
  // towards the centre of the window.
  const shift = new Group();
  const turntable = new Group();
  const rig = new Group();
  turntable.add(rig);
  shift.add(turntable);
  root.add(shift);

  const plateMat = new MeshStandardMaterial({
    metalness: 0.7,
    roughness: 0.42,
    map: finishTexture("perlage"),
    envMap: studio,
  });
  const bridgeMat = new MeshStandardMaterial({
    metalness: 0.85,
    roughness: 0.26,
    map: finishTexture("geneva"),
    envMap: studio,
  });
  const goldMat = new MeshStandardMaterial({
    metalness: 0.9,
    roughness: 0.28,
    envMap: studio,
  });
  const screwMat = new MeshStandardMaterial({
    metalness: 0.9,
    roughness: 0.2,
    envMap: studio,
  });
  const rubyMat = new MeshPhysicalMaterial({
    metalness: 0,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMap: studio,
  });
  const litMat = new MeshPhysicalMaterial({
    metalness: 0,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    emissiveIntensity: 0.9,
    envMap: studio,
  });
  const metals = [plateMat, bridgeMat, goldMat, screwMat, rubyMat, litMat];
  const springMat = new LineBasicMaterial();

  // The plate: a disc facing the caseback (+z).
  const plate = new Mesh(new CylinderGeometry(1, 1, 0.08, 96), plateMat);
  plate.rotation.x = Math.PI / 2;
  plate.position.z = PLATE_Z - 0.04;
  rig.add(plate);

  // The going train, barrel to escape wheel.
  const { centre, third, fourth, escape, balance, barrel, fork } = LAYOUT;
  const wheel = (
    at: { x: number; y: number; r: number },
    teeth: number,
    spokes: number
  ) => {
    const mesh = new Mesh(wheelGeometry(at.r, teeth, spokes), goldMat);
    mesh.position.set(at.x, at.y, TRAIN_Z);
    rig.add(mesh);
    return mesh;
  };
  const wheels = {
    barrel: wheel(barrel, 72, 5),
    centre: wheel(centre, 64, 4),
    third: wheel(third, 54, 4),
    fourth: wheel(fourth, 48, 4),
    escape: wheel(escape, ESCAPE_TEETH, 5),
  };

  // Three bridges over the train, each held by blued screws.
  const screwGeo = new CylinderGeometry(0.035, 0.035, 0.02, 20);
  // The slot across each screw head, so a turning screw is seen to turn.
  const slotGeo = new BoxGeometry(0.058, 0.006, 0.011);
  const slotMat = new MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.6 });
  const shadowGeo = new PlaneGeometry(1, 1);
  const shadowMap = shadowTexture();
  /**
   * Each bridge on its own pivot at its middle, so it can be lifted off and
   * tilted about itself: the pivot carries the lift, the tilter the tilt,
   * and the screws ride in the tilter. Under it lies a soft shadow on the
   * plate, and the wheels it covers, which light as it comes off.
   */
  const lifts = BRIDGE_BARS.map(([a, b, w]) => {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const half = Math.hypot(b.x - a.x, b.y - a.y) / 2;
    const pivot = new Group();
    pivot.position.set(mx, my, BRIDGE_Z);
    pivot.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
    const tilter = new Group();
    pivot.add(tilter);
    const mesh = new Mesh(
      bridgeGeometry({ x: -half, y: 0 }, { x: half, y: 0 }, w),
      bridgeMat
    );
    tilter.add(mesh);
    const screws = [-half, half].map((x, k) => {
      const screw = new Mesh(screwGeo, screwMat);
      const slot = new Mesh(slotGeo, slotMat);
      slot.position.y = 0.008;
      slot.rotation.y = k * 1.1;
      screw.add(slot);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(x, 0, TOP_Z - BRIDGE_Z);
      tilter.add(screw);
      return screw;
    });
    rig.add(pivot);
    const shadowMat = new MeshBasicMaterial({
      map: shadowMap,
      color: 0x000000,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const shadow = new Mesh(shadowGeo, shadowMat);
    shadow.position.set(mx, my, PLATE_Z + 0.002);
    shadow.rotation.z = pivot.rotation.z;
    const size = { x: half * 2 + w * 3, y: w * 4 };
    shadow.scale.set(size.x, size.y, 1);
    shadow.visible = false;
    rig.add(shadow);
    // The wheels this bridge covers: the train it reveals when lifted.
    const under = coveredWheels(a, b, w);
    return {
      pivot,
      tilter,
      mesh,
      screws,
      shadow,
      shadowMat,
      under,
      base: { x: mx, y: my },
      size,
      lift: { value: 0 },
    };
  });
  /** Each wheel's own gold, so a revealed wheel can glow on its own. */
  const wheelGold = WHEEL_ORDER.map((name) => {
    const mat = goldMat.clone();
    wheels[name].material = mat;
    return mat;
  });
  const glow = WHEEL_ORDER.map(() => 0);

  // The balance: a gold rim on three arms, its blued hairspring under it.
  const balanceGroup = new Group();
  balanceGroup.position.set(balance.x, balance.y, BRIDGE_Z + 0.02);
  const rimMesh = new Mesh(
    new TorusGeometry(balance.r, 0.018, 10, 72),
    goldMat
  );
  balanceGroup.add(rimMesh);
  for (let i = 0; i < 3; i++) {
    const arm = new Mesh(
      new CylinderGeometry(0.008, 0.008, balance.r * 2, 8),
      goldMat
    );
    arm.rotation.z = (i / 3) * Math.PI;
    balanceGroup.add(arm);
  }
  rig.add(balanceGroup);
  const spring: Vector3[] = [];
  for (let i = 0; i <= 360; i++) {
    const t = i / 360;
    const a = t * Math.PI * 2 * 9;
    const r = 0.03 + t * 0.2;
    spring.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  const hairspring = new Line(
    new BufferGeometry().setFromPoints(spring),
    springMat
  );
  hairspring.position.set(balance.x, balance.y, BRIDGE_Z + 0.005);
  rig.add(hairspring);

  // The pallet fork between the escape wheel and the balance.
  const forkGroup = new Group();
  forkGroup.position.set(fork.x, fork.y, TRAIN_Z + 0.03);
  forkGroup.add(
    new Mesh(
      bridgeGeometry({ x: -0.12, y: 0 }, { x: 0.12, y: 0 }, 0.02),
      bridgeMat
    )
  );
  forkGroup.add(
    new Mesh(
      bridgeGeometry({ x: 0, y: 0 }, { x: -0.3, y: -0.08 }, 0.015),
      bridgeMat
    )
  );
  rig.add(forkGroup);

  // Jewels: a gold chaton and a ruby for each project; the lit one glows.
  const jewelGroup = new Group();
  rig.add(jewelGroup);
  const chatonGeo = new CylinderGeometry(0.05, 0.055, 0.02, 28);
  const rubyGeo = new CylinderGeometry(0.03, 0.034, 0.024, 24);
  const stoneGeo = new CylinderGeometry(0.018, 0.018, 0.03, 16);
  /** Each jewel's stone by number, for the HTML name tags to follow. */
  const stones = new Map<number, Mesh>();
  const stoneList: Mesh[] = [];
  const setJewels = (count: number, lit: number) => {
    jewelGroup.clear();
    stones.clear();
    stoneList.length = 0;
    for (const seat of settings(count)) {
      const onFork = seat.on === "pallet";
      const z = onFork ? TRAIN_Z + 0.09 : TOP_Z;
      if (!onFork) {
        const chaton = new Mesh(chatonGeo, goldMat);
        chaton.rotation.x = Math.PI / 2;
        chaton.position.set(seat.x, seat.y, z - 0.01);
        jewelGroup.add(chaton);
      }
      const stone = new Mesh(
        onFork ? stoneGeo : rubyGeo,
        seat.n === lit ? litMat : rubyMat
      );
      stone.rotation.x = Math.PI / 2;
      stone.position.set(seat.x, seat.y, z + 0.004);
      if (seat.n === lit) stone.scale.setScalar(1.35);
      jewelGroup.add(stone);
      stones.set(seat.n, stone);
      stoneList.push(stone);
    }
  };

  /*
   * The loupe: a magnified view of the movement under the pointer on a
   * project page. Each frame it is shown, the scene is drawn once more
   * into a small target through a camera that sees only the square under
   * the pointer (`setViewOffset`), and that picture sits on a disc just in
   * front of the camera at the pointer. Frames only while the pointer
   * moves over the case; nothing at all elsewhere.
   */
  const loupeCam = new PerspectiveCamera(FOV, 1, 0.1, 50);
  let loupeTarget: WebGLRenderTarget | null = null;
  const loupeMat = new MeshBasicMaterial({
    depthTest: false,
    depthWrite: false,
  });
  const loupe = new Mesh(new CircleGeometry(1, 48), loupeMat);
  loupe.renderOrder = 10;
  loupe.frustumCulled = false;
  loupe.visible = false;
  root.add(loupe);
  const loupeAt = new Vector3();
  let loupeShown = false;
  const focusAt = new Vector3();
  const focus = { value: 0, x: 0, y: 0 };
  const rigInverse = new Matrix4();
  const screenUp = new Vector3();

  let pose: Pose = poseFor(sceneStore.getState().route);
  let board = parseBoard(sceneStore.getState().board);
  let lit = litJewel(board, sceneStore.getState().hovered);
  setJewels(board.jewels, lit);

  const colours = () => {
    plateMat.color.set(tokenColor("--color-scene-plate", "#d4d8dc"));
    bridgeMat.color.set(tokenColor("--color-scene-bridge", "#e4e7ea"));
    goldMat.color.set(tokenColor("--color-scene-wheel", "#d2a07f"));
    screwMat.color.set(tokenColor("--color-scene-screw", "#1c3491"));
    springMat.color.set(tokenColor("--color-scene-screw", "#1c3491"));
    const ruby = tokenColor("--color-scene-ruby", "#c0143c");
    rubyMat.color.set(ruby);
    litMat.color.set(ruby);
    litMat.emissive.set(ruby);
    hemi.color.set(tokenColor("--color-scene-sky", "#fff4ee"));
    hemi.groundColor.set(tokenColor("--color-scene-floor", "#6d5448"));
    // The key's token carries the grade: white by day, dimmed at night, so
    // the caseback side reads as a lit movement in a dark room.
    key.color.set(tokenColor("--color-scene-key", "#ffffff"));
    rim.color.set(tokenColor("--color-scene-rim", "#ffffff"));
    const level = (key.color.r + key.color.g + key.color.b) / 3;
    for (const m of metals) m.envMapIntensity = 0.35 + 0.65 * level;
    for (const m of wheelGold) {
      m.color.copy(goldMat.color);
      m.emissive.copy(goldMat.color);
      m.envMapIntensity = goldMat.envMapIntensity;
    }
    kick();
  };
  colours();

  /** Takes the store's route, board and hover; re-lays the jewels when they change. */
  const sync = (state: SceneState, force = false) => {
    pose = poseFor(state.route);
    // A card pointed at or focused lights its jewel; leaving it, the page's own.
    const next = parseBoard(state.board);
    const nextLit = litJewel(next, state.hovered);
    const relay = force || next.jewels !== board.jewels || nextLit !== lit;
    board = next;
    lit = nextLit;
    if (relay) setJewels(board.jewels, lit);
    kick();
  };

  /*
   * The escapement: each beat the balance lands at one end of its swing and
   * the escape wheel lets one half tooth through; half a beat later the
   * balance passes its rest. Two frames a beat, 12 a second, and none
   * between bursts.
   */
  let beats = 0;
  let swing = 0;
  let half: number | undefined;
  const beat = () => {
    if (!pose.running || !motionOn()) return;
    beats++;
    swing = beats % 2 ? AMPLITUDE : -AMPLITUDE;
    kick();
    window.clearTimeout(half);
    half = window.setTimeout(() => {
      swing = 0;
      kick();
    }, BEAT_MS / 2);
  };

  /**
   * Theme, store and beat, bound while the world is mounted. Attaching
   * again (a remount) first catches up with whatever changed meanwhile;
   * detaching also frees the GPU copies, which three.js uploads again if
   * the world is drawn after a later attach.
   */
  function attach() {
    colours();
    sync(sceneStore.getState(), true);
    staleTags();
    const offTheme = watchTheme(colours);
    const fonts = document.fonts;
    fonts?.addEventListener("loadingdone", staleTags);
    const offStore = sceneStore.subscribe((state, prev) => {
      // The page's tags may have changed with anything the store heard.
      tagsStale = true;
      if (
        state.route !== prev.route ||
        state.board !== prev.board ||
        state.hovered !== prev.hovered
      ) {
        sync(state);
      }
      kick();
    });
    const offBeat = onBeat(beat);
    return () => {
      window.clearTimeout(half);
      swing = 0;
      offBeat();
      offStore();
      offTheme();
      fonts?.removeEventListener("loadingdone", staleTags);
      loupeTarget?.dispose();
      loupeTarget = null;
      loupeMat.map = null;
      releaseGpu(root);
    };
  }

  /*
   * The HTML name tags over their jewels. Laying them reads the DOM and
   * costs a layout, so it runs only when the jewels move on screen (the
   * beat turns the wheels, not the rig) or the page, its fonts or the
   * store changed since the last lay.
   */
  const tagAt = new Vector3();
  const tagView = new Matrix4();
  const laidView = new Matrix4();
  const laid = { width: 0, height: 0 };
  let laidCamera: PerspectiveCamera | null = null;
  let tagsStale = true;
  let laidTags: LaidTag[] = [];
  /** The lens on screen, px, while it is shown. */
  const lens = { x: 0, y: 0, r: LOUPE_PX / 2 };
  /** Tags the lens would cover step aside: hidden until it moves off. */
  const hideUnderLoupe = (at: typeof lens | null) => {
    for (const tag of laidTags) {
      const under = at ? circleTouches(tag, at.x, at.y, at.r + 4) : false;
      if (under !== (tag.el.dataset.underLoupe === "")) {
        if (under) tag.el.dataset.underLoupe = "";
        else delete tag.el.dataset.underLoupe;
      }
    }
  };
  /** Jewels and screws on screen, px: what the loupe leans towards. */
  const interest: { x: number; y: number }[] = [];
  let interests = 0;
  const pointAt = (
    object: Mesh,
    camera: PerspectiveCamera,
    w: number,
    h: number
  ) => {
    object.getWorldPosition(tagAt).project(camera);
    let p = interest[interests];
    if (!p) {
      p = { x: 0, y: 0 };
      interest[interests] = p;
    }
    p.x = ((tagAt.x + 1) / 2) * w;
    p.y = ((1 - tagAt.y) / 2) * h;
    interests++;
  };
  const aim = { x: 0, y: 0 };
  const staleTags = () => {
    tagsStale = true;
    kick();
  };
  /** Each jewel's centre on screen as last laid, px, for a click to pick. */
  const centres = new Map<number, { x: number; y: number }>();
  /** The jewel under (x, y) in the window, px, from 1; 0 for none. */
  const pickAt = (x: number, y: number) => {
    if (!laidCamera) return 0;
    centres.clear();
    for (const n of stones.keys()) {
      const at = tagCentre(n);
      if (at) centres.set(n, at);
    }
    return nearestJewel(centres, x, y, PICK_REACH);
  };
  const tagCentre = (n: number) => {
    const stone = stones.get(n);
    if (!stone || !laidCamera) return null;
    stone.getWorldPosition(tagAt).project(laidCamera);
    return {
      x: ((tagAt.x + 1) / 2) * laid.width,
      y: ((1 - tagAt.y) / 2) * laid.height,
    };
  };
  function tags(camera: PerspectiveCamera, width: number, height: number) {
    root.updateMatrixWorld();
    camera.updateMatrixWorld();
    tagView
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(rig.matrixWorld);
    const moved =
      !tagView.equals(laidView) ||
      width !== laid.width ||
      height !== laid.height;
    if (!moved && !tagsStale) return;
    laidView.copy(tagView);
    laid.width = width;
    laid.height = height;
    laidCamera = camera;
    tagsStale = false;
    if (!document.querySelector("[data-cb-tag]")) {
      laidTags = [];
      return;
    }
    laidTags = layTags(document, tagCentre, width, height);
    hideUnderLoupe(loupeShown ? lens : null);
  }

  function drawLoupe(
    gl: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    width: number,
    height: number
  ) {
    const held = touchLoupe.on;
    const want =
      pose.loupe &&
      (held || input.inside) &&
      !input.dragging &&
      sceneStore.getState().visible;
    if (!want) {
      if (loupeShown) {
        loupe.visible = false;
        loupeShown = false;
        hideUnderLoupe(null);
      }
      return;
    }
    const dpr = gl.getPixelRatio();
    if (!loupeTarget) {
      const size = Math.round(LOUPE_PX * Math.min(2, dpr));
      loupeTarget = new WebGLRenderTarget(size, size);
      loupeMat.map = loupeTarget.texture;
      loupeMat.needsUpdate = true;
    }
    // The square under the pointer, magnified, seen from the same camera.
    const px = held ? touchLoupe.px : input.px;
    const py = held ? touchLoupe.py : input.py;
    const cx = ((px + 1) / 2) * width;
    const cy = ((1 - py) / 2) * height;
    lens.x = cx;
    lens.y = cy;
    hideUnderLoupe(lens);
    // Lean the view towards the nearest jewel or screw under the lens.
    interests = 0;
    for (const stone of stoneList) pointAt(stone, camera, width, height);
    for (const part of lifts) {
      for (const screw of part.screws) pointAt(screw, camera, width, height);
    }
    snapTowards(aim, cx, cy, interest, LOUPE_PX * 0.55, interests);
    const side = LOUPE_PX / LOUPE_ZOOM;
    loupeCam.position.copy(camera.position);
    loupeCam.quaternion.copy(camera.quaternion);
    loupeCam.fov = camera.fov;
    loupeCam.aspect = width / Math.max(1, height);
    loupeCam.setViewOffset(
      width,
      height,
      aim.x - side / 2,
      aim.y - side / 2,
      side,
      side
    );
    loupeCam.updateMatrixWorld();
    loupe.visible = false;
    gl.setRenderTarget(loupeTarget);
    gl.clear();
    gl.render(scene, loupeCam);
    gl.setRenderTarget(null);
    // The disc: one unit in front of the camera, under the pointer, sized
    // to LOUPE_PX on screen.
    const d = 1;
    const unit =
      (2 * d * Math.tan(((camera.fov / 2) * Math.PI) / 180)) / height;
    loupeAt.set(px, py, 0.5).unproject(camera).sub(camera.position).normalize();
    loupe.position
      .copy(camera.position)
      .addScaledVector(
        loupeAt,
        d / loupeAt.dot(camera.getWorldDirection(focusAt))
      );
    loupe.quaternion.copy(camera.quaternion);
    loupe.scale.setScalar((LOUPE_PX / 2) * unit);
    loupe.visible = true;
    loupeShown = true;
  }

  let driven = false;
  let lastDriven = 0;
  const turn = { value: pose.turn };
  const tilt = { value: pose.tilt };

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number,
    gl?: WebGLRenderer,
    scene?: Scene
  ) {
    const dt = Math.min(delta, 1 / 20);
    const moving = motionOn();
    // The route's pose, damped; a drag, pinch or key turns the turntable
    // round it. The register's crown turns the movement one jewel's share
    // of a turn per click (`dial`).
    let busy = inspect(turntable, delta);
    const turnTo =
      pose.turn + (board.dial * Math.PI * 2) / Math.max(1, board.jewels);
    const close = pose.close === "balance";
    const focusTo = close || (board.focus && lit > 0) ? 1 : 0;
    if (moving) {
      busy = dampKey(turn, "value", turnTo, 0.14, dt) || busy;
      busy = dampKey(tilt, "value", pose.tilt, 0.14, dt) || busy;
      busy = dampKey(focus, "value", focusTo, 0.22, dt) || busy;
    } else {
      turn.value = turnTo;
      tilt.value = pose.tilt;
      focus.value = focusTo;
    }
    rig.rotation.set(-tilt.value, 0, turn.value);

    // Bridges come off as their sections open: the screws turn out, then
    // the bridge lifts towards the viewer and up the screen, tilting, its
    // shadow spreading on the plate and the wheels under it lighting.
    root.updateMatrixWorld();
    rigInverse.copy(rig.matrixWorld).invert();
    screenUp.set(0, 1, 0).transformDirection(rigInverse);
    screenUp.z = 0;
    if (screenUp.lengthSq() < 1e-6) screenUp.set(0, 1, 0);
    screenUp.normalize();
    for (let k = 0; k < glow.length; k++) glow[k] = 0;
    for (let i = 0; i < lifts.length; i++) {
      const part = lifts[i];
      if (!part) continue;
      const to = i < BRIDGES && bridgeOpen(board.open, i) ? 1 : 0;
      if (moving) busy = dampKey(part.lift, "value", to, 0.2, dt) || busy;
      else part.lift.value = to;
      const t = part.lift.value;
      const unscrew = ease(t / SCREW_SHARE);
      const off = ease((t - SCREW_SHARE * 0.6) / (1 - SCREW_SHARE * 0.6));
      for (const screw of part.screws) {
        screw.position.z = TOP_Z - BRIDGE_Z + unscrew * SCREW_OUT;
        screw.rotation.y = -unscrew * SCREW_TURNS;
      }
      part.pivot.position.set(
        part.base.x + screenUp.x * LIFT_UP * off,
        part.base.y + screenUp.y * LIFT_UP * off,
        BRIDGE_Z + LIFT_OUT * off
      );
      part.tilter.rotation.set(TILT_SIDE * off, -TILT_END * off, 0);
      part.shadow.visible = off > 0.01;
      part.shadowMat.opacity = 0.6 * off * (1 - 0.3 * off);
      part.shadow.position.set(
        part.base.x + (0.04 + screenUp.x * LIFT_UP * 0.5) * off,
        part.base.y + (-0.05 + screenUp.y * LIFT_UP * 0.5) * off,
        PLATE_Z + 0.002
      );
      const spread = 1 + 0.45 * off;
      part.shadow.scale.set(part.size.x * spread, part.size.y * spread, 1);
      for (const k of part.under) glow[k] = Math.max(glow[k] ?? 0, off);
    }
    for (let k = 0; k < wheelGold.length; k++) {
      const mat = wheelGold[k];
      if (mat) mat.emissiveIntensity = REVEAL_GLOW * (glow[k] ?? 0);
    }

    // Focus: the lit jewel is drawn in towards the centre; a close pose
    // brings its part all the way, the balance lifted clear of its bridge.
    balanceGroup.position.z =
      BRIDGE_Z + 0.02 + (close ? 0.07 * focus.value : 0);
    hairspring.position.z = BRIDGE_Z + 0.005 + (close ? 0.07 * focus.value : 0);
    const subject = close ? balanceGroup : stones.get(lit);
    if (subject && focus.value > 0) {
      shift.position.set(0, 0, 0);
      shift.updateMatrixWorld();
      subject.getWorldPosition(focusAt);
      const k = (close ? 1 : FOCUS_SHIFT) * focus.value;
      focus.x = -focusAt.x * k;
      focus.y = -focusAt.y * k;
    } else {
      focus.x = 0;
      focus.y = 0;
    }
    shift.position.set(focus.x, focus.y, 0);

    // The train, stepped by the beat: the escape wheel half a tooth a beat.
    const escapeAngle = -(beats / 2) * ((Math.PI * 2) / ESCAPE_TEETH);
    wheels.escape.rotation.z = escapeAngle;
    wheels.fourth.rotation.z = -escapeAngle / 8;
    wheels.third.rotation.z = escapeAngle / 60;
    wheels.centre.rotation.z = -escapeAngle / 480;
    wheels.barrel.rotation.z = escapeAngle / 3600;
    balanceGroup.rotation.z = swing;
    hairspring.rotation.z = swing * 0.3;
    forkGroup.rotation.z = beats % 2 ? 0.12 : -0.12;

    const aspect = width / Math.max(1, height);
    const fit = 1.0 / Math.tan(((FOV / 2) * Math.PI) / 180);
    // A little closer than edge to edge, so the tilted plate fills the
    // window and leaves no crescent of well above it.
    const distance =
      (fit * FRAME * (1 - (close ? CLOSE_ZOOM : FOCUS_ZOOM) * focus.value)) /
      Math.min(1, aspect);
    camera.fov = FOV;
    camera.aspect = aspect;
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    tags(camera, width, height);
    if (gl && scene) drawLoupe(gl, scene, camera, width, height);

    // The beat alone makes ~12fps bursts, which the perf monitor would read
    // as a slow device; only continuous runs (arrival, a drag, a scroll) count.
    const now = performance.now();
    if (busy || delta < DRIVEN_DT) {
      lastDriven = now;
      if (!driven) onDriven((driven = true));
    } else if (driven && now - lastDriven > DRIVEN_HOLD_MS) {
      onDriven((driven = false));
    }

    settle(busy);
  }

  return { root, frame, attach, pickAt };
}

/** The movement behind the sapphire caseback, beating with the dial. */
export function World({ inspect }: { inspect: InspectFrame }) {
  const [driven, setDriven] = React.useState(true);
  const [w] = React.useState(() => createWorld(inspect, setDriven));
  React.useEffect(() => {
    const detach = w.attach();
    picker.at = w.pickAt;
    return () => {
      if (picker.at === w.pickAt) picker.at = null;
      detach();
    };
  }, [w]);
  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      w.frame(
        state.camera,
        state.size.width,
        state.size.height,
        delta,
        state.gl,
        state.scene
      );
    }
  });
  return (
    <>
      <primitive object={w.root} />
      <SceneMonitor paused={!driven} />
    </>
  );
}

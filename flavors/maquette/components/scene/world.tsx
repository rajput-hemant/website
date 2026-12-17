import * as React from "react";
import {
  BAY,
  parseBoard,
  type Block,
  type Material,
} from "@/flavors/maquette/lib/model";
import {
  blockCenter,
  boundsOf,
  CARD,
  LIFT,
  PLINTH,
  REVEAL,
  SITE,
  STOREY,
} from "@/flavors/maquette/lib/scene/axo";
import {
  eyeOf,
  fitScratch,
  fitView,
  FOV,
  type V3,
  type View,
} from "@/flavors/maquette/lib/scene/camera";
import { placePins } from "@/flavors/maquette/lib/scene/labels";
import { poseFor, type Pose } from "@/flavors/maquette/lib/scene/poses";
import { lightAt, lightVector } from "@/flavors/maquette/lib/sun";
import { sunStore } from "@/flavors/maquette/lib/sun-store";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  ShadowMaterial,
  SpotLight,
  Vector3,
  type WebGLRenderer,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import type { Posable } from "@/lib/scene/inspect";
import { dampKey } from "@/lib/scene/math";
import { releaseGpu } from "@/lib/scene/release";
import { sceneStore, type SceneState } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

const TREES = 6;
const MATERIALS: readonly (Material | "plinth")[] = [
  "card",
  "foam",
  "grey",
  "wood",
  "plinth",
];

/** A seeded jitter in -0.5..0.5, so trees stand where they stood last visit. */
const jitter = (k: number) => {
  const x = Math.sin(k * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

const isNight = () => document.documentElement.dataset.theme === "dark";

/** A soft dark pool under the plinth: a radial gradient, no text. */
function contactTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(64, 64, 24, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,0.6)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

type Piece = { block: Block; group: Group; lift: { value: number } };

/** Steps the inspect and poses its group; whether it still moves. */
type InspectFrame = (object: Posable, dt: number) => boolean;

export function createWorld(
  gl: {
    shadowMap: Pick<WebGLRenderer["shadowMap"], "enabled" | "type">;
  } & Pick<WebGLRenderer, "toneMapping">,
  inspect: InspectFrame
) {
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFShadowMap;
  // Neutral tone mapping keeps white card white under a strong sun.
  gl.toneMapping = NeutralToneMapping;
  const big = sceneStore.getState().tier === 2;

  const root = new Group();
  // The inspect turns and zooms this group; the route's pose turns the rig in it.
  const turntable = new Group();
  const rig = new Group();
  turntable.add(rig);
  root.add(turntable);

  // One hemisphere fill, the sun by day and a single spotlight by night.
  const hemi = new HemisphereLight(0xffffff, 0x9a9994, 0.9);
  root.add(hemi);
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.castShadow = true;
  const map = big ? 2048 : 1024;
  sun.shadow.mapSize.set(map, map);
  Object.assign(sun.shadow.camera, {
    left: -6,
    right: 6,
    top: 6,
    bottom: -6,
    near: 0.5,
    far: 40,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.015;
  // The night lamp: a wide, soft pool that takes in the whole plinth.
  const spot = new SpotLight(0xfff0da, 7.5, 0, 0.56, 1, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.radius = 5;
  spot.shadow.bias = -0.0005;
  spot.visible = false;
  // The lights ride the plinth: the sun stands where it does over the site, whichever way the model turns.
  rig.add(sun, sun.target, spot, spot.target);

  const M = (roughness: number) =>
    new MeshStandardMaterial({ roughness, metalness: 0 });
  const mats: Record<Material | "plinth", MeshStandardMaterial> = {
    card: M(0.95),
    foam: M(1),
    grey: M(0.95),
    wood: M(0.8),
    plinth: M(0.75),
  };
  const flock = new MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    flatShading: true,
  });

  const unit = new BoxGeometry(1, 1, 1);
  const box = (
    parent: Group,
    mat: MeshStandardMaterial,
    size: readonly [number, number, number],
    at: readonly [number, number, number]
  ) => {
    const mesh = new Mesh(unit, mat);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // The plinth, its card, a floor that only takes shadow, and a contact pool.
  box(
    rig,
    mats.plinth,
    [PLINTH.w, PLINTH.h - 0.012, PLINTH.d],
    [0, -PLINTH.h / 2 - 0.006, 0]
  );
  // A hair-thin reveal at the rim, inset, that catches the light as a cut edge does.
  box(
    rig,
    mats.plinth,
    [PLINTH.w - 0.024, 0.012, PLINTH.d - 0.024],
    [0, -0.006, 0]
  );
  box(rig, mats.card, [SITE.w + 0.38, CARD, SITE.d + 0.08], [0, CARD / 2, 0]);
  const floorMat = new ShadowMaterial({ opacity: 0.16 });
  const floor = new Mesh(new PlaneGeometry(40, 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -PLINTH.h;
  floor.receiveShadow = true;
  rig.add(floor);
  const pool = new Mesh(
    new PlaneGeometry(PLINTH.w * 1.3, PLINTH.d * 1.45),
    new MeshBasicMaterial({
      map: contactTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.3,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = -PLINTH.h + 0.002;
  rig.add(pool);

  // Dowel trees and one scale figure, placed on free bays.
  const dowel = new CylinderGeometry(0.012, 0.012, 1, 6);
  // Flocked lichen crowns: a squat, faceted ball in foam grey, as model shops make them.
  const crown = new IcosahedronGeometry(0.12, 1);
  const person = new CapsuleGeometry(0.022, 0.12, 4, 8);
  const extras = new Group();
  rig.add(extras);

  const site = new Group();
  rig.add(site);
  let pieces: Piece[] = [];

  /** Card slabs with a recessed reveal under each, so storeys can be counted. */
  function massing(b: Block, mat: MeshStandardMaterial) {
    const g = new Group();
    const w = b.cols * BAY;
    const d = b.rows * BAY;
    for (let s = 0; s < b.storeys; s++) {
      const y = CARD + s * STOREY;
      box(g, mat, [w - 0.05, REVEAL, d - 0.05], [0, y + REVEAL / 2, 0]);
      box(
        g,
        mat,
        [w, STOREY - REVEAL, d],
        [0, y + REVEAL + (STOREY - REVEAL) / 2, 0]
      );
    }
    return g;
  }

  /** Still going up: columns on the bay grid, a slab at every storey, the top left open. */
  function skeleton(b: Block, mat: MeshStandardMaterial) {
    const g = new Group();
    const w = b.cols * BAY;
    const d = b.rows * BAY;
    const h = b.storeys * STOREY;
    for (let i = 0; i <= b.cols; i++)
      for (let j = 0; j <= b.rows; j++)
        box(
          g,
          mat,
          [0.04, h, 0.04],
          [-w / 2 + i * BAY, CARD + h / 2, -d / 2 + j * BAY]
        );
    for (let s = 0; s < b.storeys; s++)
      box(
        g,
        mat,
        [w + 0.04, 0.03, d + 0.04],
        [0, CARD + s * STOREY + 0.015, 0]
      );
    return g;
  }

  function build(blocks: readonly Block[]) {
    site.clear();
    extras.clear();
    pieces = blocks.map((block) => {
      const group =
        block.material === "wood"
          ? skeleton(block, mats.wood)
          : massing(block, mats[block.material]);
      const c = blockCenter(block);
      group.position.set(c.x, 0, c.z);
      site.add(group);
      return { block, group, lift: { value: 0 } };
    });

    // Trees on bays at least one clear of every block, spread by a fixed stride.
    const taken = (i: number, j: number) =>
      blocks.some(
        (b) =>
          i >= b.i - 1 && i <= b.i + b.cols && j >= b.j - 1 && j <= b.j + b.rows
      );
    const free: [number, number][] = [];
    for (let j = 1; j < 10; j += 2)
      for (let i = 1; i < 15; i += 3) if (!taken(i, j)) free.push([i, j]);
    const step = Math.max(1, Math.floor(free.length / TREES));
    free
      .filter((_, k) => k % step === 0)
      .slice(0, TREES)
      .forEach(([i, j], k) => {
        // Off the bay grid a little, so they read as planted, not parked.
        const x = (i + 0.5 + jitter(i * 31 + j) * 0.7) * BAY - SITE.w / 2;
        const z = (j + 0.5 + jitter(j * 17 + i * 3) * 0.7) * BAY - SITE.d / 2;
        const h = 0.3 + ((k * 37) % 10) / 100;
        const stem = new Mesh(dowel, mats.wood);
        stem.scale.y = h;
        stem.position.set(x, CARD + h / 2, z);
        stem.castShadow = true;
        const ball = new Mesh(crown, flock);
        ball.scale.set(1, 0.82, 1);
        ball.rotation.y = jitter(k + 5) * Math.PI;
        ball.position.set(x, CARD + h + 0.06, z);
        ball.castShadow = true;
        ball.receiveShadow = true;
        extras.add(stem, ball);
        if (k === 0) {
          const figure = new Mesh(person, mats.grey);
          figure.position.set(x + BAY * 0.6, CARD + 0.082, z + 0.05);
          figure.castShadow = true;
          extras.add(figure);
        }
      });
  }

  const tones = { low: new Color(), high: new Color() };
  const colours = () => {
    for (const key of MATERIALS) {
      mats[key].color.set(tokenColor(`--color-scene-${key}`, "#efefeb"));
    }
    flock.color.set(tokenColor("--color-scene-flock", "#c9cbc4"));
    hemi.groundColor.set(tokenColor("--color-scene-ground", "#9a9994"));
    tones.low.set(tokenColor("--color-scene-low", "#ffc795"));
    tones.high.set(tokenColor("--color-scene-sun", "#fff8ee"));
    spot.color.copy(tones.high);
    kick();
  };

  let route = sceneStore.getState().route;
  let boardText = sceneStore.getState().board;
  let pose: Pose = poseFor(route);
  let board = parseBoard(boardText);
  const yaw = { value: pose.yaw };
  const pitch = { value: pose.pitch };

  build(board.blocks);
  colours();

  // A hovered plaque, or the page's own piece, lifts its piece off the site.
  // Items are `piece:<slug>` (plaques, vitrines) or `role:<id>` (phasing rows).
  const pieceOf = (hovered: string | null) =>
    hovered?.replace(/^(piece|role):/, "");
  let hoveredPiece = pieceOf(sceneStore.getState().hovered);

  /** A new page, or a new board, builds its site. */
  const sync = (state: SceneState) => {
    hoveredPiece = pieceOf(state.hovered);
    if (state.route === route && state.board === boardText) return;
    route = state.route;
    boardText = state.board;
    pose = poseFor(route);
    board = parseBoard(boardText);
    bounds = boundsOf(board);
    build(board.blocks);
  };

  /**
   * Theme, store and the study's sun, bound while the world is mounted.
   * Attaching again (a remount) first catches up with whatever changed
   * meanwhile; detaching also frees the GPU copies (shadow maps included),
   * which three.js makes again if the world is drawn after a later attach.
   */
  function attach() {
    colours();
    sync(sceneStore.getState());
    pinsStale = true;
    const offTheme = watchTheme(colours);
    const offStore = sceneStore.subscribe((state) => {
      sync(state);
      // The page's pins may have changed with anything the store heard.
      pinsStale = true;
      kick();
    });
    const offSun = sunStore.subscribe(() => kick());
    const fonts = document.fonts;
    const restyle = () => {
      pinsStale = true;
      kick();
    };
    fonts?.addEventListener("loadingdone", restyle);
    return () => {
      offStore();
      offTheme();
      offSun();
      fonts?.removeEventListener("loadingdone", restyle);
      releaseGpu(root);
    };
  }

  const target = new Vector3();
  const current = new Vector3();
  const toward = new Vector3();
  const pinAt = new Vector3();
  let first = true;

  /** Eases the light toward the study's time (or the lamp's bearing); returns whether it still moves. */
  function light(delta: number, live: boolean) {
    const night = isNight();
    const v = lightVector(lightAt(sunStore.getState().minutes, night));
    target.set(v.x, v.y, v.z);
    let moving = false;
    if (first || !live) {
      current.copy(target);
      first = false;
    } else {
      current.lerp(target, 1 - Math.pow(1 - 0.11, delta * 60));
      if (current.distanceToSquared(target) > 1e-7) moving = true;
      else current.copy(target);
    }
    sun.visible = !night;
    spot.visible = night;
    floorMat.opacity = night ? 0.3 : 0.16;
    toward.copy(current).normalize();
    if (night) {
      spot.position.copy(toward).multiplyScalar(9);
      // A warm fill off the room, so the foam and the plinth's edge never go black.
      hemi.intensity = 0.3;
    } else {
      // A low sun is warm and weak; it whitens as it climbs.
      const e = Math.max(toward.y, 0.03);
      sun.position.copy(toward).multiplyScalar(14);
      sun.color.copy(tones.low).lerp(tones.high, Math.min(1, e * 2.2));
      sun.intensity = 1.5 + 2.4 * Math.min(1, e * 1.7);
      hemi.intensity = 1.2 + 0.9 * e;
    }
    return moving;
  }

  /** A pin's label width: the number, then the name 18px in, when it shows. */
  const pinWidth = (el: HTMLElement) => {
    const name = el.querySelector("i");
    const shown = name && name.offsetWidth > 0;
    return Math.max(24, shown ? 18 + name.offsetWidth : 0);
  };

  /**
   * Moves the HTML pins over their pieces (`placePins`): a name that would
   * run off the right edge is set to the pin's left, and where two labels
   * would overlap the farther pin rises on a longer stem. Stems sit in their
   * own layer under every head, so none crosses a name. Which names show is
   * written first, then every width is read before any pin moves: one layout.
   */
  const pinView = new Matrix4();
  const pinnedView = new Matrix4();
  const pinned = { width: 0, height: 0, lift: -1 };
  let pinsStale = true;
  const anchors: { x: number; y: number; w: number; on: boolean }[] = [];
  const pinEls: HTMLElement[] = [];
  function pins(camera: PerspectiveCamera, width: number, height: number) {
    // Laying the pins reads the DOM and costs a layout: only when the site
    // moved on screen (a turn, a lift) or the page or its fonts changed. The
    // sun easing alone moves none of them.
    pinView
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(site.matrixWorld);
    let lift = 0;
    for (let i = 0; i < pieces.length; i++) {
      lift += (pieces[i]?.lift.value ?? 0) * (i + 1);
    }
    if (
      !pinsStale &&
      lift === pinned.lift &&
      width === pinned.width &&
      height === pinned.height &&
      pinView.equals(pinnedView)
    ) {
      return;
    }
    pinsStale = false;
    pinnedView.copy(pinView);
    pinned.width = width;
    pinned.height = height;
    pinned.lift = lift;
    anchors.length = 0;
    pinEls.length = 0;
    const all = document.querySelectorAll<HTMLElement>("[data-mq-pin]");
    // Writes first: which pieces are on, so their names show before widths are read.
    for (const el of all) {
      const piece = pieces.find((p) => p.block.id === el.dataset.mqPin);
      el.toggleAttribute("data-on", !!piece && piece.lift.value > LIFT / 2);
    }
    for (const el of all) {
      const piece = pieces.find((p) => p.block.id === el.dataset.mqPin);
      const stem = el.parentElement?.querySelector<HTMLElement>(
        `[data-mq-stem="${CSS.escape(el.dataset.mqPin ?? "")}"]`
      );
      if (!piece) {
        el.style.opacity = "0";
        if (stem) stem.style.opacity = "0";
        continue;
      }
      pinAt.set(0, CARD + piece.block.storeys * STOREY + 0.12, 0);
      piece.group.localToWorld(pinAt);
      pinAt.project(camera);
      anchors.push({
        x: ((pinAt.x + 1) / 2) * width - 12,
        y: ((1 - pinAt.y) / 2) * height - 38,
        w: pinWidth(el),
        on: piece.lift.value > LIFT / 2,
      });
      pinEls.push(el);
    }
    const placed = placePins(anchors, width, 0);
    placed.forEach(({ x, y, rise, flip, terse }, i) => {
      const el = pinEls[i];
      if (!el) return;
      const stem = el.parentElement?.querySelector<HTMLElement>(
        `[data-mq-stem="${CSS.escape(el.dataset.mqPin ?? "")}"]`
      );
      const at = `translate(${x.toFixed(1)}px, ${(y - rise).toFixed(1)}px)`;
      el.toggleAttribute("data-flip", flip);
      el.toggleAttribute("data-terse", terse);
      el.style.opacity = "1";
      el.style.transform = at;
      if (stem) {
        stem.style.opacity = "1";
        stem.style.transform = at;
        stem.style.height = `${(14 + rise).toFixed(1)}px`;
      }
    });
  }

  /** The route's camera, fitted to the board and eased between pages. */
  const scratch = fitScratch();
  const fitted: View = {
    yaw: 0,
    pitch: 0,
    aspect: 1,
    distance: 20,
    right: 0,
    up: 0,
  };
  const eased = { distance: 0, right: 0, up: 0 };
  let bounds: V3[] = boundsOf(board);
  let fresh = true;

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number
  ) {
    const live = motionOn();
    const dt = Math.min(delta, 1 / 20);
    let busy = false;

    // The route's pose, eased; a drag, pinch or key turns the turntable round it.
    busy = inspect(turntable, delta);
    busy = dampKey(yaw, "value", pose.yaw, live ? 0.11 : 0.3, dt) || busy;
    busy = dampKey(pitch, "value", pose.pitch, live ? 0.11 : 0.3, dt) || busy;

    for (const piece of pieces) {
      const up =
        hoveredPiece === piece.block.id || board.focus === piece.block.id;
      const to = up ? LIFT : 0;
      if (live) busy = dampKey(piece.lift, "value", to, 0.11, dt) || busy;
      else piece.lift.value = to;
      piece.group.position.y = piece.lift.value;
    }

    busy = light(dt, live) || busy;

    rig.rotation.y = yaw.value;
    const aspect = width / Math.max(1, height);
    fitView(bounds, yaw.value, pitch.value, aspect, undefined, fitted, scratch);
    if (fresh || !live) {
      eased.distance = fitted.distance;
      eased.right = fitted.right;
      eased.up = fitted.up;
      fresh = false;
    } else {
      // A new board (another page) eases the eye in or out with the pose.
      busy = dampKey(eased, "distance", fitted.distance, 0.11, dt) || busy;
      busy = dampKey(eased, "right", fitted.right, 0.11, dt) || busy;
      busy = dampKey(eased, "up", fitted.up, 0.11, dt) || busy;
    }
    fitted.distance = eased.distance;
    fitted.right = eased.right;
    fitted.up = eased.up;
    const { eye, target: look } = eyeOf(fitted);
    camera.fov = FOV;
    camera.aspect = aspect;
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(look.x, look.y, look.z);
    camera.updateProjectionMatrix();
    root.updateMatrixWorld();
    pins(camera, width, height);
    settle(busy);
  }

  return { root, frame, attach };
}

/** The site model on its plinth, under the study's sun or the night lamp. */
export function World({ inspect }: { inspect: InspectFrame }) {
  const gl = useThree((state) => state.gl);
  const [w] = React.useState(() => createWorld(gl, inspect));
  React.useEffect(() => w.attach(), [w]);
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

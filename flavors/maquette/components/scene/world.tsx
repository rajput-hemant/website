import * as React from "react";
import {
  BAY,
  boardShape,
  parseBoard,
  siteOf,
  type Block,
  type Board,
  type Material,
  type Site,
} from "@/flavors/maquette/lib/model";
import {
  dropBlock,
  modelStore,
  pickItem,
} from "@/flavors/maquette/lib/model-store";
import {
  bayAt,
  blockCenter,
  boundsOf,
  CARD,
  focusYaw,
  LIFT,
  plinthOf,
  REVEAL,
  siteSize,
  STOREY,
} from "@/flavors/maquette/lib/scene/axo";
import {
  eyeOf,
  fitScratch,
  fitView,
  FOV,
  type Eye,
  type V3,
  type View,
} from "@/flavors/maquette/lib/scene/camera";
import { dropClick } from "@/flavors/maquette/lib/scene/drop-input";
import { placePins, stemStyle } from "@/flavors/maquette/lib/scene/labels";
import { poseFor, type Pose } from "@/flavors/maquette/lib/scene/poses";
import { lightAt, lightVector } from "@/flavors/maquette/lib/sun";
import { sunStore } from "@/flavors/maquette/lib/sun-store";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  RepeatWrapping,
  ShadowMaterial,
  Shape,
  SpotLight,
  Vector2,
  Vector3,
  type Object3D,
  type WebGLRenderer,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import type { Posable } from "@/lib/scene/inspect";
import { dampKey } from "@/lib/scene/math";
import { releaseGpu } from "@/lib/scene/release";
import { sceneStore, type SceneState } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

/** Trees on the full site; a smaller site gets fewer, the project page's turntable none. */
const TREES = 6;
const MATERIALS: readonly (Material | "plinth")[] = [
  "card",
  "foam",
  "grey",
  "wood",
  "plinth",
];
/** How far a storey not yet built hangs above its place on the work page, model units. */
const DROP = 0.9;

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

/**
 * A 1:100 figure cut from card: 1.8 m tall (0.18 units, a storey being
 * 3 m), head, shoulders, arms at the sides and two legs, a millimetre thick.
 * Stands on its feet at the origin.
 */
function figureGeometry() {
  const s = new Shape();
  // Half the outline, mirrored: feet, legs, hips, arms, shoulders, neck.
  const half: readonly [number, number][] = [
    [0.004, 0],
    [0.013, 0],
    [0.012, 0.085],
    [0.019, 0.088],
    [0.02, 0.1],
    [0.021, 0.14],
    [0.016, 0.152],
    [0.005, 0.154],
    [0.004, 0.158],
  ];
  const [first] = half;
  s.moveTo(-(first?.[0] ?? 0), 0);
  for (const [x, y] of half) s.lineTo(x, y);
  s.absarc(0, 0.168, 0.011, -Math.PI / 2 + 0.35, Math.PI * 1.5 - 0.35, false);
  for (let k = half.length - 1; k >= 0; k--) {
    const [x, y] = half[k] ?? [0, 0];
    s.lineTo(-x, y);
  }
  // The gap between the legs.
  s.lineTo(-0.004, 0);
  s.lineTo(-0.002, 0.07);
  s.lineTo(0.002, 0.07);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false });
  g.translate(0, 0, -0.002);
  return g;
}

/** The section's poché: hatching at 45 degrees, as a drawing marks a cut, drawn once. */
function hatchTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = "rgba(0,0,0,0.72)";
    g.lineWidth = 5;
    for (let k = -64; k <= 64; k += 32) {
      g.beginPath();
      g.moveTo(k, 64);
      g.lineTo(k + 64, 0);
      g.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

type Piece = {
  block: Block;
  group: Group;
  /** Lifted off the site: pointed at, focused, or the page's own. */
  lift: { value: number };
  /** Set down: 1 in place, 0 hanging above it (a storey not yet built, a block still falling). */
  set: { value: number };
  /** Its own material, when the section plane clips it. */
  own: MeshStandardMaterial | null;
  /** The cut faces, one per storey band, moved with the plane. */
  caps: Group | null;
};

/** Steps the inspect and poses its group; whether it still moves. */
type InspectFrame = (object: Posable, dt: number) => boolean;

export function createWorld(
  gl: {
    shadowMap: Pick<WebGLRenderer["shadowMap"], "enabled" | "type">;
  } & Pick<WebGLRenderer, "toneMapping">,
  inspect: InspectFrame
) {
  const big = sceneStore.getState().tier === 2;
  gl.shadowMap.enabled = true;
  // Soft-filtered shadows at the top tier, so edges fall off instead of dithering.
  gl.shadowMap.type = big ? PCFSoftShadowMap : PCFShadowMap;
  // Neutral tone mapping keeps white card white under a strong sun.
  gl.toneMapping = NeutralToneMapping;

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
  spot.shadow.mapSize.set(map, map);
  spot.shadow.radius = 4;
  spot.shadow.bias = -0.0006;
  spot.shadow.normalBias = 0.02;
  spot.visible = false;
  // At night a cool, weak rim from across the room, opposite the lamp, so
  // the faces turned from it keep their edges and never read as black.
  const rimLight = new DirectionalLight(0xb9c6dc, 0.5);
  rimLight.visible = false;
  // The lights ride the plinth: the sun stands where it does over the site, whichever way the model turns.
  rig.add(sun, sun.target, spot, spot.target, rimLight, rimLight.target);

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
  // The poché glows a little, as a section's cut is drawn heavier than its
  // elevation, so it reads under the low sun and the night lamp alike.
  const hatchMap = hatchTexture();
  const hatch = new MeshStandardMaterial({
    roughness: 0.95,
    metalness: 0,
    map: hatchMap,
    emissiveMap: hatchMap,
    emissiveIntensity: 0.3,
    side: DoubleSide,
  });

  const unit = new BoxGeometry(1, 1, 1);
  // The section plane through an open frame: a sheet of basswood-tinted tracing.
  const sheet = new MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    side: DoubleSide,
  });
  // Context while a piece is chosen: foam, see-through, casting no shade of its own weight.
  const ghostMat = new MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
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

  // The plinth, its card, a floor that only takes shadow, and a contact pool;
  // sized to each board's site (`stage`).
  const plinth = box(rig, mats.plinth, [1, 1, 1], [0, 0, 0]);
  // A hair-thin reveal at the rim, inset, that catches the light as a cut edge does.
  const rim = box(rig, mats.plinth, [1, 0.012, 1], [0, -0.006, 0]);
  const card = box(rig, mats.card, [1, CARD, 1], [0, CARD / 2, 0]);
  const floorMat = new ShadowMaterial({ opacity: 0.16 });
  const floor = new Mesh(new PlaneGeometry(40, 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  rig.add(floor);
  const pool = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({
      map: contactTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.3,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  rig.add(pool);

  let site: Site = { w: 16, d: 11 };
  function stage(next: Site) {
    site = next;
    const p = plinthOf(next);
    const c = siteSize(next);
    plinth.scale.set(p.w, p.h - 0.012, p.d);
    plinth.position.y = -p.h / 2 - 0.006;
    rim.scale.set(p.w - 0.024, 0.012, p.d - 0.024);
    card.scale.set(c.w + 0.38, CARD, c.d + 0.08);
    floor.position.y = -p.h;
    pool.scale.set(p.w * 1.3, p.d * 1.45, 1);
    pool.position.y = -p.h + 0.002;
  }

  // Dowel trees and one scale figure.
  const dowel = new CylinderGeometry(0.012, 0.012, 1, 6);
  // Flocked lichen crowns: a squat, faceted ball in foam grey, as model shops make them.
  const crown = new IcosahedronGeometry(0.12, 1);
  const extras = new Group();
  rig.add(extras);
  // The scale figure: 1.8 m at 1:100, a person cut from grey card, as a
  // model maker's figures are, who stands beside the chosen piece.
  const figure = new Mesh(figureGeometry(), mats.grey);
  figure.castShadow = true;
  // The chosen piece's footing: a basswood line round it on the card.
  const footing = new Group();
  for (let k = 0; k < 4; k++) footing.add(new Mesh(unit, mats.wood));
  footing.visible = false;
  rig.add(figure, footing);

  const blocksGroup = new Group();
  rig.add(blocksGroup);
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

  /** A quad facing east, its hatching at one size whatever the quad's size. */
  function capQuad(
    parent: Group,
    d: number,
    h: number,
    y: number,
    mat: MeshStandardMaterial = hatch
  ) {
    const geometry = new PlaneGeometry(d, h);
    const uv = geometry.getAttribute("uv");
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, uv.getX(k) * (d / 0.2), uv.getY(k) * (h / 0.2));
    }
    const quad = new Mesh(geometry, mat);
    quad.rotation.y = Math.PI / 2;
    quad.position.y = y;
    quad.receiveShadow = true;
    parent.add(quad);
  }

  // The section plane, in the world; set from the piece's own frame each frame.
  const cutPlane = new Plane(new Vector3(-1, 0, 0), 0);
  const cutLocal = new Plane(new Vector3(-1, 0, 0), 0);
  const cut = { value: modelStore.getState().cut };

  let route = sceneStore.getState().route;
  let boardText = sceneStore.getState().board;
  let pose: Pose = poseFor(route);
  let board: Board = parseBoard(boardText);
  const yaw = { value: pose.yaw };
  /** Where the yaw settles: the pose, swung toward a chosen piece on the index. */
  let yawTo = pose.yaw;
  const pitch = { value: pose.pitch };

  /** Whether this page's section plane cuts `b`: the project page's own piece. */
  const cuts = (b: Block) => route === "project" && b.id === board.focus;

  /** Where the figure stands with no piece to stand by: beside the first tree. */
  const rest = { x: 0, z: 0 };

  function build(blocks: readonly Block[]) {
    const before = new Map(pieces.map((p) => [p.block.id, p.set.value]));
    blocksGroup.clear();
    extras.clear();
    for (const p of pieces) p.own?.dispose();
    pieces = blocks.map((block) => {
      const clipped = cuts(block);
      let own: MeshStandardMaterial | null = null;
      if (clipped) {
        own = mats[block.material].clone();
        own.clippingPlanes = [cutPlane];
        own.clipShadows = true;
      }
      const mat = own ?? mats[block.material];
      const group =
        block.material === "wood" ? skeleton(block, mat) : massing(block, mat);
      let caps: Group | null = null;
      if (clipped && block.material === "wood") {
        // An open frame cut through: the plane as a sheet of tracing with
        // the slabs' end grain hatched on it, so the frame has a section too.
        caps = new Group();
        const d = block.rows * BAY + 0.04;
        const h = block.storeys * STOREY;
        capQuad(caps, d, h, CARD + h / 2, sheet);
        for (let s = 0; s < block.storeys; s++)
          capQuad(caps, d, 0.03, CARD + s * STOREY + 0.015);
        group.add(caps);
      } else if (clipped) {
        caps = new Group();
        const d = block.rows * BAY;
        for (let s = 0; s < block.storeys; s++) {
          const y = CARD + s * STOREY;
          capQuad(caps, d - 0.05, REVEAL, y + REVEAL / 2);
          capQuad(caps, d, STOREY - REVEAL, y + REVEAL + (STOREY - REVEAL) / 2);
        }
        group.add(caps);
      }
      const c = blockCenter(block, site);
      group.position.set(c.x, (block.base ?? 0) * STOREY, c.z);
      blocksGroup.add(group);
      // A block already standing stays put; a new one on the 404 falls in.
      const was = before.get(block.id);
      const fresh = block.id.startsWith("drop:") && was === undefined;
      return {
        block,
        group,
        lift: { value: 0 },
        set: { value: fresh ? 0 : (was ?? 1) },
        own,
        caps,
      };
    });
    paint();

    // Trees on bays at least one clear of every block, spread by a stride,
    // as many as the site's area allows; none on the project page's turntable.
    const count =
      route === "project"
        ? 0
        : Math.round((TREES * site.w * site.d) / (16 * 11));
    const taken = (i: number, j: number) =>
      blocks.some(
        (b) =>
          i >= b.i - 1 && i <= b.i + b.cols && j >= b.j - 1 && j <= b.j + b.rows
      );
    const free: [number, number][] = [];
    for (let j = 1; j < site.d - 1; j += 2)
      for (let i = 1; i < site.w - 1; i += 3)
        if (!taken(i, j)) free.push([i, j]);
    const step = Math.max(1, Math.floor(free.length / Math.max(1, count)));
    const { w: sw, d: sd } = siteSize(site);
    const trees = free.filter((_, k) => k % step === 0).slice(0, count);
    trees.forEach(([i, j], k) => {
      // Off the bay grid a little, so they read as planted, not parked.
      const x = (i + 0.5 + jitter(i * 31 + j) * 0.7) * BAY - sw / 2;
      const z = (j + 0.5 + jitter(j * 17 + i * 3) * 0.7) * BAY - sd / 2;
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
    });
    const [ti, tj] = trees[0] ?? [1, site.d - 2];
    rest.x = (ti + 1.1) * BAY - sw / 2;
    rest.z = (tj + 0.6) * BAY - sd / 2;
    placeFigure();
  }

  /** Beside the page's piece (the focus) at its south-east corner, or at rest. */
  function placeFigure() {
    const near = board.focus
      ? pieces.find((p) => p.block.id === board.focus)
      : undefined;
    footing.visible = !!near && route === "projects";
    if (near) {
      const c = blockCenter(near.block, site);
      figure.position.set(
        c.x + (near.block.cols * BAY) / 2 + 0.14,
        CARD,
        c.z + (near.block.rows * BAY) / 2 + 0.08
      );
      const w = near.block.cols * BAY + 0.12;
      const d = near.block.rows * BAY + 0.12;
      const t = 0.025;
      const sides: readonly [number, number, number, number][] = [
        [0, -d / 2, w + t, t],
        [0, d / 2, w + t, t],
        [-w / 2, 0, t, d],
        [w / 2, 0, t, d],
      ];
      footing.children.forEach((bar, k) => {
        const [x, z, sx, sz] = sides[k] ?? [0, 0, 0, 0];
        bar.scale.set(sx, 0.008, sz);
        bar.position.set(c.x + x, CARD + 0.004, c.z + z);
      });
    } else {
      figure.position.set(rest.x, CARD, rest.z);
    }
  }

  /**
   * The catalogue's material filter: other pieces fade to foam. With a
   * piece chosen on the index, every other piece is set back as ghosted
   * foam, so the chosen one stands alone in its material.
   */
  function paint() {
    const { only } = modelStore.getState();
    const chosen = route === "projects" ? board.focus : null;
    for (const p of pieces) {
      const mat =
        chosen && p.block.id !== chosen
          ? ghostMat
          : only && p.block.material !== only
            ? mats.foam
            : (p.own ?? mats[p.block.material]);
      p.group.traverse((o) => {
        if (o instanceof Mesh && o.material !== hatch && o.material !== sheet)
          o.material = mat;
      });
    }
  }

  const tones = { low: new Color(), high: new Color() };
  const daySky = new Color(0xffffff);
  const nightSky = new Color(0x93a4c2);
  const colours = () => {
    for (const key of MATERIALS) {
      mats[key].color.set(tokenColor(`--color-scene-${key}`, "#efefeb"));
    }
    flock.color.set(tokenColor("--color-scene-flock", "#c9cbc4"));
    ghostMat.color.copy(mats.foam.color);
    sheet.color.copy(mats.wood.color);
    // Night: every material carries a little of its own colour as light, so
    // its darkest face stays about an eighth of its value, never black.
    const glow = isNight() ? 0.1 : 0;
    for (const mat of Object.values(mats)) {
      mat.emissive.copy(mat.color).multiplyScalar(glow);
    }
    flock.emissive.copy(flock.color).multiplyScalar(glow);
    hatch.color.set(tokenColor("--color-scene-cut", "#e9e6df"));
    hatch.emissive.copy(hatch.color);
    // The lamp leaves the east face in shade: at night the poché carries its
    // own light, as an inked cut stays legible on a dark sheet.
    hatch.emissiveIntensity = isNight() ? 0.82 : 0.3;
    for (const p of pieces) {
      p.own?.color.copy(mats[p.block.material].color);
      p.own?.emissive.copy(mats[p.block.material].emissive);
    }
    hemi.groundColor.set(tokenColor("--color-scene-ground", "#9a9994"));
    tones.low.set(tokenColor("--color-scene-low", "#ffc795"));
    tones.high.set(tokenColor("--color-scene-sun", "#fff8ee"));
    spot.color.copy(tones.high);
    kick();
  };

  /** The index dollies to its chosen piece; every other page fits the whole plinth. */
  const dollyTo = () => (route === "projects" ? board.focus : null);

  stage(siteOf(board));
  build(board.blocks);
  colours();

  // A hovered plaque, or the page's own piece, lifts its piece off the site.
  // Items are `piece:<slug>` (plaques, vitrines) or `role:<id>` (phasing rows).
  const pieceOf = (hovered: string | null) =>
    hovered?.replace(/^(piece|role):/, "");
  let hoveredPiece = pieceOf(sceneStore.getState().hovered);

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
  const eye: Eye = { eye: { x: 0, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 } };
  const eased = { distance: 0, right: 0, up: 0 };
  let bounds: V3[] = boundsOf(board, dollyTo());
  yawTo = focusYaw(board, pose.yaw, dollyTo());
  yaw.value = yawTo;
  let fresh = true;

  /** A new page, or a new board, builds its site; a new focus alone only moves the eye. */
  const sync = (state: SceneState) => {
    hoveredPiece = pieceOf(state.hovered);
    if (state.route === route && state.board === boardText) return;
    const sameShape =
      state.route === route &&
      boardShape(state.board) === boardShape(boardText);
    route = state.route;
    boardText = state.board;
    pose = poseFor(route);
    board = parseBoard(boardText);
    bounds = boundsOf(board, dollyTo());
    yawTo = focusYaw(board, pose.yaw, dollyTo());
    if (sameShape) {
      placeFigure();
      paint();
      return;
    }
    stage(siteOf(board));
    build(board.blocks);
  };

  let pinsStale = true;

  /**
   * Theme, stores and the study's sun, bound while the world is mounted.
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
    const offModel = modelStore.subscribe((state, prev) => {
      if (state.only !== prev.only) paint();
      pinsStale = true;
      kick();
    });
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
      offModel();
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
    rimLight.visible = night;
    floorMat.opacity = night ? 0.3 : 0.16;
    toward.copy(current).normalize();
    if (night) {
      spot.position.copy(toward).multiplyScalar(9);
      rimLight.position.set(-toward.x * 9, 5, -toward.z * 9);
      // A cool fill off the room, so a face turned from the lamp stays card.
      hemi.color.copy(nightSky);
      hemi.intensity = 0.62;
    } else {
      // A low sun is warm and weak; it whitens as it climbs.
      const e = Math.max(toward.y, 0.03);
      sun.position.copy(toward).multiplyScalar(14);
      sun.color.copy(tones.low).lerp(tones.high, Math.min(1, e * 2.2));
      sun.intensity = 1.5 + 2.4 * Math.min(1, e * 1.7);
      hemi.color.copy(daySky);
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

  let stageCamera = new PerspectiveCamera();
  /** A world point to stage pixels, in place. */
  const toStage = (v: Vector3, width: number, height: number) => {
    v.project(stageCamera);
    v.x = ((v.x + 1) / 2) * width;
    v.y = ((1 - v.y) / 2) * height;
    return v;
  };

  /** Whether a piece shows as on: lifted, or the project page's own. */
  const isOn = (p: Piece) =>
    p.lift.value > LIFT / 2 ||
    (route === "project" && p.block.id === board.focus);

  /**
   * Moves the HTML pins over their pieces (`placePins`): a name that would
   * run off the right edge is set to the pin's left, and where two labels
   * would overlap the farther pin rises on a longer stem. Stems sit in their
   * own layer under every head, so none crosses a name. Which names show is
   * written first, then every width is read before any pin moves: one layout.
   * The section's labels (`data-mq-cut`) ride the cut face the same way.
   */
  const pinView = new Matrix4();
  const pinnedView = new Matrix4();
  const pinned = { width: 0, height: 0, lift: -1 };
  const anchors: { x: number; y: number; w: number; on: boolean }[] = [];
  const pinEls: HTMLElement[] = [];
  function pins(width: number, height: number) {
    // Laying the pins reads the DOM and costs a layout: only when the site
    // moved on screen (a turn, a lift, the cut) or the page or its fonts
    // changed. The sun easing alone moves none of them.
    pinView
      .multiplyMatrices(
        stageCamera.projectionMatrix,
        stageCamera.matrixWorldInverse
      )
      .multiply(blocksGroup.matrixWorld);
    let lift = cut.value * 1e3;
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      lift += ((p?.lift.value ?? 0) + (p?.set.value ?? 0) * 7) * (i + 1);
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
      el.toggleAttribute("data-on", !!piece && isOn(piece));
    }
    for (const el of all) {
      const piece = pieces.find((p) => p.block.id === el.dataset.mqPin);
      const stem = el.parentElement?.querySelector<HTMLElement>(
        `[data-mq-stem="${CSS.escape(el.dataset.mqPin ?? "")}"]`
      );
      if (!piece || piece.set.value < 0.5) {
        el.style.opacity = "0";
        if (stem) stem.style.opacity = "0";
        continue;
      }
      pinAt.set(0, CARD + piece.block.storeys * STOREY + 0.12, 0);
      piece.group.localToWorld(pinAt);
      toStage(pinAt, width, height);
      anchors.push({
        x: pinAt.x - 12,
        y: pinAt.y - 38,
        w: pinWidth(el),
        on: isOn(piece),
      });
      pinEls.push(el);
    }
    const placed = placePins(anchors, width, 0);
    placed.forEach(({ x, y, rise, lead, flip, terse }, i) => {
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
        const led = stemStyle(x, y, rise, lead);
        stem.style.opacity = "1";
        stem.style.transform = led.transform;
        stem.style.height = led.height;
      }
    });
    cutLabels(width, height);
  }

  /**
   * The section's labels on the cut face: a year beside each storey band
   * (`storey:<n>`) and the cut bay's tool over each row (`row:<n>`), placed
   * where the face is on screen. Hidden when no plane cuts this page.
   */
  function cutLabels(width: number, height: number) {
    const els = document.querySelectorAll<HTMLElement>("[data-mq-cut]");
    if (els.length === 0) return;
    const piece = pieces.find((p) => cuts(p.block));
    for (const el of els) {
      const [kind, n] = (el.dataset.mqCut ?? "").split(":");
      const k = Number(n);
      if (!piece || !Number.isFinite(k)) {
        el.style.opacity = "0";
        continue;
      }
      const b = piece.block;
      const w = b.cols * BAY;
      const d = b.rows * BAY;
      const x = -w / 2 + cut.value * w;
      if (kind === "storey") {
        pinAt.set(x, CARD + (k + 0.5) * STOREY, d / 2);
      } else {
        // The cut bay's tools, over the middle of the cut's top edge.
        pinAt.set(x, CARD + b.storeys * STOREY + 0.04, 0);
      }
      piece.group.localToWorld(pinAt);
      toStage(pinAt, width, height);
      el.style.opacity = "1";
      el.style.transform = `translate(${pinAt.x.toFixed(1)}px, ${pinAt.y.toFixed(1)}px)`;
    }
  }

  const ray = new Raycaster();
  const pointer = new Vector2();
  /** A click on the 404's empty site: a foam block on the bays under it. */
  function dropAt() {
    dropClick.pending = false;
    pointer.set(dropClick.x, dropClick.y);
    ray.setFromCamera(pointer, stageCamera);
    if (route === "ask" || route === "lab" || route === "about") {
      // A review table: a click on a card or a test block picks it.
      const hit = ray.intersectObject(blocksGroup, true)[0];
      let o: Object3D | null = hit?.object ?? null;
      while (o) {
        const on = o;
        const piece = pieces.find((p) => p.group === on);
        if (piece) {
          pickItem(piece.block.id);
          return;
        }
        o = o.parent;
      }
      return;
    }
    if (route !== "notfound") return;
    const hit = ray.intersectObject(card, false)[0];
    if (!hit) return;
    const p = rig.worldToLocal(hit.point);
    const bay = bayAt(site, p.x, p.z);
    if (bay) dropBlock(bay.i, bay.j);
  }

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number
  ) {
    stageCamera = camera;
    const live = motionOn();
    const dt = Math.min(delta, 1 / 20);
    let busy = false;

    // The route's pose, eased; a drag, pinch or key turns the turntable round it.
    busy = inspect(turntable, delta);
    busy = dampKey(yaw, "value", yawTo, live ? 0.08 : 0.3, dt) || busy;
    busy = dampKey(pitch, "value", pose.pitch, live ? 0.11 : 0.3, dt) || busy;

    const { built, cut: cutTo } = modelStore.getState();
    // The section plane eases to where the reader (or the story) set it.
    if (live) busy = dampKey(cut, "value", cutTo, 0.14, dt) || busy;
    else cut.value = cutTo;

    for (const piece of pieces) {
      const up =
        hoveredPiece === piece.block.id ||
        (board.focus === piece.block.id && route !== "project");
      const to = up ? LIFT : 0;
      if (live) busy = dampKey(piece.lift, "value", to, 0.11, dt) || busy;
      else piece.lift.value = to;
      // A storey not yet built on the work page hangs above its place, out of sight.
      const placed =
        route === "work" ? ((piece.block.base ?? 0) < built ? 1 : 0) : 1;
      if (live)
        busy = dampKey(piece.set, "value", placed, 0.12, dt, 1e-3) || busy;
      else piece.set.value = placed;
      piece.group.visible = piece.set.value > 0.002;
      piece.group.position.y =
        (piece.block.base ?? 0) * STOREY +
        piece.lift.value +
        (1 - piece.set.value) * DROP;
      if (piece.caps) {
        const w = piece.block.cols * BAY;
        piece.caps.position.x = -w / 2 + cut.value * w;
        piece.caps.visible = cut.value > 0.002 && cut.value < 0.998;
      }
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
      // A new board (another page) or a chosen piece dollies the eye in or out.
      busy = dampKey(eased, "distance", fitted.distance, 0.1, dt) || busy;
      busy = dampKey(eased, "right", fitted.right, 0.1, dt) || busy;
      busy = dampKey(eased, "up", fitted.up, 0.1, dt) || busy;
    }
    fitted.distance = eased.distance;
    fitted.right = eased.right;
    fitted.up = eased.up;
    eyeOf(fitted, eye);
    camera.fov = FOV;
    camera.aspect = aspect;
    camera.position.set(eye.eye.x, eye.eye.y, eye.eye.z);
    camera.lookAt(eye.target.x, eye.target.y, eye.target.z);
    camera.updateProjectionMatrix();
    root.updateMatrixWorld();
    camera.updateMatrixWorld();

    // The plane, from the cut piece's own frame into the world.
    for (const p of pieces) {
      if (!p.own) continue;
      const w = p.block.cols * BAY;
      cutLocal.constant = -w / 2 + cut.value * w;
      cutPlane.copy(cutLocal).applyMatrix4(p.group.matrixWorld);
    }

    if (dropClick.pending) dropAt();
    pins(width, height);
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

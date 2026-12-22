import {
  decodeBoard,
  figureItem,
} from "@/flavors/ringdown/lib/harmonograph/board";
import {
  dialFigureNow,
  dialVersion,
  onDialFigure,
} from "@/flavors/ringdown/lib/harmonograph/dial";
import {
  figureFor,
  latestYear,
  MAX_POINTS,
  nudged,
  pointCount,
  positionAt,
  traceInto,
  type Figure,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  onPageHover,
  pageHover,
} from "@/flavors/ringdown/lib/harmonograph/hover";
import {
  ARM_ROOT_Y,
  CARD,
  frameFor,
  PEN,
  PIVOTS,
  SOLIDS,
  TOP_TRAVEL,
  type Frame,
  type Material,
  type Rig,
} from "@/flavors/ringdown/lib/harmonograph/instrument";
import { onNudge, takeNudge } from "@/flavors/ringdown/lib/harmonograph/nudge";
import { onScrub, scrubNow } from "@/flavors/ringdown/lib/harmonograph/scrub";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  ShaderMaterial,
  Vector2,
  Vector3,
  type PerspectiveCamera,
  type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { probe } from "./pointer";
import { grainTexture, roomTexture } from "./surfaces";

/** Swings per second at the start, and once the drawing hurries. */
const RATE_START = 1.6;
const RATE_FAST = 7.5;
/** Seconds before the drawing starts to hurry, and until it is at full pace. */
const HURRY_FROM = 2.5;
const HURRY_TO = 7;
/** How fast the swing dies once the pen has lifted, per second. */
const STILL = 2.6;
/** Below this the pendulums are at rest and the clock may sleep. */
const AT_REST = 0.0025;
/** The ink's half width on the card (table units) and its least, in pixels. */
const INK_HALF = 0.0011;
const INK_MIN_PX = 1.2;
/** The card's surface, a hair above the paper solid. */
const INK_Y = CARD.center[1] + 0.0007;
/** How high the pen lifts from the card when a figure is done. */
const LIFT = 0.035;

const INK_VERTEX = /* glsl */ `
uniform vec2 uResolution;
uniform float uHalf;
uniform float uMinPx;
attribute vec2 aNormal;
attribute float aSide;
attribute float aIndex;
varying float vSide;
varying float vIndex;
varying float vCover;
void main() {
  mat4 mvp = projectionMatrix * modelViewMatrix;
  vec4 c = mvp * vec4(position, 1.0);
  vec4 e = mvp * vec4(position + vec3(aNormal.x, 0.0, aNormal.y) * uHalf, 1.0);
  vec2 half_res = uResolution * 0.5;
  float px = length(e.xy / e.w * half_res - c.xy / c.w * half_res);
  // Too fine for the screen: drawn a little wider and lighter, as ink is.
  float grow = px < uMinPx ? uMinPx / max(px, 1e-4) : 1.0;
  vCover = clamp(sqrt(px / uMinPx), 0.62, 1.0);
  vec3 p = position + vec3(aNormal.x, 0.0, aNormal.y) * uHalf * grow * aSide;
  vSide = aSide;
  vIndex = aIndex;
  gl_Position = mvp * vec4(p, 1.0);
}
`;

const INK_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform float uHead;
uniform float uOpacity;
varying float vSide;
varying float vIndex;
varying float vCover;
void main() {
  if (vIndex > uHead) discard;
  float edge = 1.0 - abs(vSide);
  float aa = fwidth(vSide);
  float alpha = clamp(edge / max(aa, 1e-4), 0.0, 1.0) * vCover * uOpacity;
  // The wet line at the pen is a touch darker for a moment.
  alpha *= 0.82 + 0.18 * smoothstep(uHead - 24.0, uHead, vIndex);
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uInk, alpha);
  #include <colorspace_fragment>
}
`;

type Ink = {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  position: Float32Array;
  normal: Float32Array;
  /** The traced line on the card, xy per point. */
  xy: Float32Array;
  count: number;
};

/** The ribbon's static parts for MAX_POINTS points: sides, indices, order. */
function inkGeometry() {
  const n = MAX_POINTS;
  const position = new Float32Array(n * 2 * 3);
  const normal = new Float32Array(n * 2 * 2);
  const side = new Float32Array(n * 2);
  const order = new Float32Array(n * 2);
  const index = new Uint16Array((n - 1) * 6);
  for (let i = 0; i < n; i++) {
    side[i * 2] = -1;
    side[i * 2 + 1] = 1;
    order[i * 2] = i;
    order[i * 2 + 1] = i;
    if (i < n - 1) {
      const a = i * 2;
      index.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("aNormal", new BufferAttribute(normal, 2));
  g.setAttribute("aSide", new BufferAttribute(side, 1));
  g.setAttribute("aIndex", new BufferAttribute(order, 1));
  g.setIndex(new BufferAttribute(index, 1));
  g.setDrawRange(0, 0);
  return { g, position, normal };
}

/** Writes a traced line into the ribbon's buffers. Allocates nothing. */
function writeInk(ink: Ink, count: number) {
  const { xy, position, normal } = ink;
  const n = Math.min(count, MAX_POINTS);
  for (let i = 0; i < n; i++) {
    const x = xy[i * 2] ?? 0;
    const y = xy[i * 2 + 1] ?? 0;
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    let dx = (xy[b * 2] ?? 0) - (xy[a * 2] ?? 0);
    let dy = (xy[b * 2 + 1] ?? 0) - (xy[a * 2 + 1] ?? 0);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const wx = CARD.center[0] + x * CARD.figure;
    const wz = CARD.center[2] - y * CARD.figure;
    for (let s = 0; s < 2; s++) {
      const v = i * 2 + s;
      position[v * 3] = wx;
      position[v * 3 + 1] = INK_Y;
      position[v * 3 + 2] = wz;
      // The normal in table xz: the line runs (dx, -dy) on the table.
      normal[v * 2] = dy;
      normal[v * 2 + 1] = dx;
    }
  }
  ink.count = n;
  const g = ink.mesh.geometry;
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("aNormal");
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  g.setDrawRange(0, Math.max(0, n - 1) * 6);
}

function solidGeometry(s: (typeof SOLIDS)[number], pivot: readonly number[]) {
  if (s.kind === "box") {
    const g = new BoxGeometry(s.size[0], s.size[1], s.size[2]);
    g.translate(
      s.center[0] - (pivot[0] ?? 0),
      s.center[1] - (pivot[1] ?? 0),
      s.center[2] - (pivot[2] ?? 0)
    );
    return g;
  }
  const g = new CylinderGeometry(s.rTop, s.rBottom, s.height, 32, 1);
  g.translate(
    s.base[0] - (pivot[0] ?? 0),
    s.base[1] + s.height / 2 - (pivot[1] ?? 0),
    s.base[2] - (pivot[2] ?? 0)
  );
  return g;
}

const RIGS: readonly Rig[] = ["table", "a", "b", "c", "card"];
const MATERIALS: readonly Material[] = [
  "wood",
  "endgrain",
  "brass",
  "steel",
  "paper",
];

const pivotOf = (rig: Rig): readonly number[] =>
  rig === "a" || rig === "b" || rig === "c" ? PIVOTS[rig] : [0, 0, 0];

/**
 * The harmonograph as plain three.js under the shared R3F root: the table,
 * its three pendulums, the card and the pen, lit softly, and the figure in
 * ink on the card, drawn as the pendulums swing down. The page's hover
 * chooses the figure; a push from the pointer or the page draws a second
 * figure in violet over it. When the swing has died the world says so and
 * the clock sleeps. `attach` builds and subscribes; `detach` unsubscribes
 * and frees every geometry and program, so a later `attach` starts clean.
 */
export function createHarmonographWorld() {
  const root = new Group();
  // Lit as a catalogue's engraver lights a plate: one key from high on the
  // left that models every turned part, a cooler fill from behind on the
  // right for the rims, and a low sky so the shadow sides stay dark.
  const hemi = new HemisphereLight(0xffffff, 0x444444, 0.7);
  const sun = new DirectionalLight(0xffffff, 2.4);
  sun.position.set(-2.6, 4.2, 2.6);
  const fill = new DirectionalLight(0xdde4f0, 0.6);
  fill.position.set(3.4, 1.6, -2.2);
  const standard: Record<Material, MeshStandardMaterial> = {
    wood: new MeshStandardMaterial({ roughness: 0.58, metalness: 0 }),
    endgrain: new MeshStandardMaterial({ roughness: 0.78, metalness: 0 }),
    brass: new MeshStandardMaterial({ roughness: 0.3, metalness: 0.85 }),
    steel: new MeshStandardMaterial({ roughness: 0.3, metalness: 0.75 }),
    paper: new MeshStandardMaterial({ roughness: 0.95, metalness: 0 }),
  };
  /** Turned wood: the same grain, running along the turning. */
  const turnedWood = new MeshStandardMaterial({ roughness: 0.5, metalness: 0 });
  const allMaterials = [...MATERIALS.map((m) => standard[m]), turnedWood];
  /** Made on attach (they need a document), freed on detach. */
  let textures: Texture[] = [];
  const inkUniforms = () => ({
    uResolution: { value: new Vector2(1, 1) },
    uHalf: { value: INK_HALF },
    uMinPx: { value: INK_MIN_PX },
    uInk: { value: new Color("#1f1c18") },
    uHead: { value: -1 },
    uOpacity: { value: 1 },
  });
  const inkMaterial = (u: ReturnType<typeof inkUniforms>) =>
    new ShaderMaterial({
      uniforms: u,
      vertexShader: INK_VERTEX,
      fragmentShader: INK_FRAGMENT,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  const mainUniforms = inkUniforms();
  const pushUniforms = inkUniforms();
  const mainMaterial = inkMaterial(mainUniforms);
  const pushMaterial = inkMaterial(pushUniforms);

  /** The rigs' groups: each pendulum tilts about its gimbal. */
  const groups: Record<Rig, Group> = {
    table: new Group(),
    a: new Group(),
    b: new Group(),
    c: new Group(),
    card: new Group(),
  };
  const pen = new Group();
  const armA = new Group();
  const armB = new Group();

  let built: {
    meshes: Mesh[];
    main: Ink;
    push: Ink;
  } | null = null;
  let attached = false;
  let boardKey = "";
  let board = decodeBoard(null);
  let hovered = -1;
  let frame: Frame | null = null;
  let offStore = () => {};
  let offTheme = () => {};
  let offHover = () => {};
  let offNudge = () => {};
  let offDial = () => {};
  let offScrub = () => {};

  /* The drawing's state. */
  let figure: Figure | null = null;
  /** The figure after the latest push, drawn in violet; null before any. */
  let after: Figure | null = null;
  let shown = -2;
  /** Pendulum time, in swings, of whichever figure the pen follows. */
  let t = 0;
  /** Seconds since the figure (or the push) began. */
  let elapsed = 0;
  /** What is left of the swing after the pen lifted: 1 while drawing. */
  let fade = 1;
  let lifted = 0;
  let frames = 0;
  let published: string | null = null;
  let publishedIndex = -1;
  const at = [0, 0, 0, 0, 0, 0];
  const scratch = [0, 0, 0, 0, 0, 0];
  const v0 = new Vector3();
  const v1 = new Vector3();
  const up = new Vector3(0, 1, 0);
  const q = new Quaternion();

  function colors() {
    standard.wood.color.setStyle(tokenColor("--color-wood", "#7e532f"));
    standard.endgrain.color
      .setStyle(tokenColor("--color-wood", "#7e532f"))
      .multiplyScalar(0.78);
    standard.brass.color.setStyle(tokenColor("--color-brass", "#b38b3e"));
    standard.steel.color.setStyle(tokenColor("--color-steel", "#8e9396"));
    standard.paper.color.setStyle(tokenColor("--color-card", "#fbf9f3"));
    // Good paper reads bright under any light: it carries a little of its own.
    standard.paper.emissive.copy(standard.paper.color).multiplyScalar(0.22);
    mainUniforms.uInk.value.setStyle(tokenColor("--color-figure", "#1f1c18"));
    pushUniforms.uInk.value.setStyle(tokenColor("--color-accent", "#5a3d98"));
    const light = tokenColor("--color-light", "#fff8ea");
    sun.color.setStyle(light);
    hemi.color.setStyle(light);
    hemi.groundColor.setStyle(tokenColor("--color-ground", "#f1ede4"));
    turnedWood.color.copy(standard.wood.color);
    const night = document.documentElement.dataset.theme === "dark";
    sun.intensity = night ? 1.7 : 2.4;
    fill.intensity = night ? 0.7 : 0.6;
    hemi.intensity = night ? 0.5 : 0.7;
    const room = night ? 0.55 : 1;
    standard.brass.envMapIntensity = room;
    standard.steel.envMapIntensity = room;
    kick();
  }

  /** The grain on the wood and the room in the brass, once per attach. */
  function surface() {
    const grain = grainTexture();
    const room = roomTexture();
    if (grain) {
      standard.wood.map = grain;
      standard.wood.bumpMap = grain;
      standard.wood.bumpScale = 0.6;
      // The apron's faces are narrow: fewer, wider lines across them.
      const end = grain.clone();
      end.repeat.set(1.5, 0.2);
      standard.endgrain.map = end;
      // Round a turning the grain runs along its length.
      const along = grain.clone();
      along.center.set(0.5, 0.5);
      along.rotation = Math.PI / 2;
      along.repeat.set(1, 0.3);
      turnedWood.map = along;
      turnedWood.bumpMap = along;
      turnedWood.bumpScale = 0.4;
      textures.push(grain, end, along);
    }
    if (room) {
      standard.brass.envMap = room;
      standard.steel.envMap = room;
      textures.push(room);
    }
    for (const m of allMaterials) m.needsUpdate = true;
  }

  function unsurface() {
    for (const tex of textures) tex.dispose();
    textures = [];
    for (const m of allMaterials) {
      m.map = null;
      m.bumpMap = null;
      m.envMap = null;
    }
  }

  /** Box wood takes the flat grain; turned wood, the grain along its length. */
  const materialOf = (s: (typeof SOLIDS)[number]) =>
    s.kind === "turned" && s.material === "wood"
      ? turnedWood
      : standard[s.material];

  function build() {
    const meshes: Mesh[] = [];
    for (const rig of RIGS) {
      const group = groups[rig];
      const pivot = pivotOf(rig);
      group.position.set(pivot[0] ?? 0, pivot[1] ?? 0, pivot[2] ?? 0);
      for (const material of allMaterials) {
        const parts = SOLIDS.filter(
          (s) => s.rig === rig && materialOf(s) === material
        ).map((s) => solidGeometry(s, pivot));
        if (parts.length === 0) continue;
        const merged = mergeGeometries(parts);
        for (const p of parts) p.dispose();
        if (!merged) continue;
        const mesh = new Mesh(merged, material);
        group.add(mesh);
        meshes.push(mesh);
      }
      root.add(group);
    }
    // The pen: a brass block on a steel point, where the two arms meet.
    const block = new Mesh(
      new CylinderGeometry(PEN.radius, PEN.radius, 0.06, 24),
      standard.brass
    );
    block.position.y = PEN.block - PEN.tip;
    const point = new Mesh(
      new CylinderGeometry(0.009, 0.002, PEN.block - PEN.tip - 0.03, 12),
      standard.steel
    );
    point.position.y = (PEN.block - PEN.tip - 0.03) / 2;
    pen.add(block, point);
    meshes.push(block, point);
    const arm = (group: Group) => {
      const g = new CylinderGeometry(0.007, 0.007, 1, 8);
      g.translate(0, 0.5, 0);
      const mesh = new Mesh(g, standard.brass);
      group.add(mesh);
      meshes.push(mesh);
    };
    arm(armA);
    arm(armB);
    root.add(pen, armA, armB, hemi, sun, fill);

    const ink = (material: ShaderMaterial): Ink => {
      const { g, position, normal } = inkGeometry();
      const mesh = new Mesh(g, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      groups.card.add(mesh);
      meshes.push(mesh);
      return {
        mesh,
        position,
        normal,
        xy: new Float32Array(MAX_POINTS * 2),
        count: 0,
      };
    };
    built = { meshes, main: ink(mainMaterial), push: ink(pushMaterial) };
  }

  function free() {
    if (!built) return;
    for (const m of built.meshes) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    for (const rig of RIGS) root.remove(groups[rig]);
    root.remove(pen, armA, armB, hemi, sun, fill);
    built = null;
    figure = null;
    after = null;
    shown = -2;
    published = null;
    publishedIndex = -1;
  }

  /**
   * Starts drawing from a still card: plate `index` of the board, or the
   * dials' own figure (`key` below -1 names it, `dial` is it).
   */
  function begin(key: number, dial: Figure | null = null) {
    if (!built) return;
    shown = key;
    const index = dial ? dial.index : key;
    const source = dial ? null : board.sources[index];
    after = null;
    built.push.mesh.geometry.setDrawRange(0, 0);
    pushUniforms.uHead.value = -1;
    t = 0;
    elapsed = 0;
    fade = 1;
    lifted = 0;
    if (!source && !dial) {
      figure = null;
      built.main.mesh.geometry.setDrawRange(0, 0);
      mainUniforms.uHead.value = -1;
      return;
    }
    figure =
      dial ??
      (source ? figureFor(source, index, latestYear(board.sources)) : null);
    if (!figure) return;
    const count = pointCount(figure);
    traceInto(figure, 0, figure.swings, count, built.main.xy, scratch);
    writeInk(built.main, count);
    mainUniforms.uHead.value = motionOn() ? 0 : count;
    if (!motionOn()) t = figure.swings;
  }

  /** A push: the figure that follows, traced into the violet ribbon. */
  function push(by: readonly [number, number]) {
    if (!built || !figure) return;
    const current = after ?? figure;
    const next = nudged(current, t, by, fade);
    after = next;
    const count = pointCount(next);
    traceInto(next, 0, next.swings, count, built.push.xy, scratch);
    writeInk(built.push, count);
    pushUniforms.uHead.value = 0;
    // The first figure stops where the pen left it.
    if (current === figure) {
      const head = mainUniforms.uHead.value;
      mainUniforms.uHead.value = Math.min(head, built.main.count);
    }
    t = 0;
    elapsed = 0;
    fade = 1;
    kick();
  }

  function readStore() {
    const next = sceneStore.getState().board ?? "";
    if (next !== boardKey) {
      boardKey = next;
      board = decodeBoard(sceneStore.getState().board);
      shown = -2;
    }
  }

  function attach() {
    if (attached) return;
    attached = true;
    surface();
    build();
    offStore = sceneStore.subscribe((s, prev) => {
      if (s.board !== prev.board) {
        readStore();
        kick();
      }
    });
    offHover = onPageHover(() => {
      hovered = pageHover();
      kick();
    });
    offNudge = onNudge(() => kick());
    offDial = onDialFigure(() => kick());
    offScrub = onScrub(() => kick());
    offTheme = watchTheme(colors);
    readStore();
    hovered = pageHover();
    colors();
  }

  function detach() {
    if (!attached) return;
    attached = false;
    offStore();
    offTheme();
    offHover();
    offNudge();
    offDial();
    offScrub();
    offDial = () => {};
    offScrub = () => {};
    offStore = () => {};
    offTheme = () => {};
    offHover = () => {};
    offNudge = () => {};
    free();
    unsurface();
    for (const m of allMaterials) m.dispose();
    mainMaterial.dispose();
    pushMaterial.dispose();
    boardKey = "";
    board = decodeBoard(null);
    hovered = -1;
    frame = null;
    frames = 0;
    settle(false);
  }

  /**
   * The figure the page asks for: a pointed-at plate, then the dials'
   * figure, then the page's own. A dial figure's key is below -2, one per
   * version, so each new setting starts a new drawing.
   */
  function wanted(): number {
    if (hovered >= 0 && hovered < board.sources.length) return hovered;
    if (dialFigureNow()) return -3 - dialVersion();
    if (board.focus >= 0) return board.focus;
    return board.sources.length > 0 ? 0 : -1;
  }

  function placeCamera(camera: PerspectiveCamera, f: Frame) {
    camera.position.set(f.eye[0], f.eye[1], f.eye[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(f.target[0], f.target[1], f.target[2]);
    camera.fov = f.fov;
    camera.near = 0.1;
    camera.far = 40;
    camera.updateProjectionMatrix();
  }

  function aim(arm: Group, fromX: number, fromY: number, fromZ: number) {
    v0.set(fromX, fromY, fromZ);
    v1.copy(pen.position)
      .setY(pen.position.y + PEN.block - PEN.tip)
      .sub(v0);
    const len = v1.length();
    arm.position.copy(v0);
    q.setFromUnitVectors(up, v1.normalize());
    arm.quaternion.copy(q);
    arm.scale.set(1, len, 1);
  }

  /** Sets the rods, the card, the pen and the arms where the swing puts them. */
  function pose(px: number, py: number, tx: number, ty: number) {
    const k = CARD.figure;
    const lenTop = ARM_ROOT_Y;
    // Each pen pendulum's top moves a little of the pen's travel.
    const ax = px * k * TOP_TRAVEL * 3;
    const bz = -py * k * TOP_TRAVEL * 3;
    groups.a.rotation.set(0, 0, -Math.atan2(ax, lenTop));
    groups.b.rotation.set(Math.atan2(bz, lenTop), 0, 0);
    // The table pendulum carries the card round in its orbit.
    const cx = tx * k;
    const cz = -ty * k;
    groups.c.rotation.set(Math.atan2(cz, 0.6), 0, -Math.atan2(cx, 0.6));
    groups.card.position.set(cx, 0, cz);
    pen.position.set(
      CARD.center[0] + px * k,
      PEN.tip + lifted * LIFT,
      CARD.center[2] - py * k
    );
    aim(armA, PIVOTS.a[0] + ax, ARM_ROOT_Y, PIVOTS.a[2]);
    aim(armB, PIVOTS.b[0], ARM_ROOT_Y, PIVOTS.b[2] + bz);
  }

  function tick(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dt: number,
    dpr = 1
  ) {
    if (!attached || !built || !width || !height) return;
    frames++;
    const want = frameFor(width / height);
    if (want !== frame) {
      frame = want;
      placeCamera(camera, want);
    }
    mainUniforms.uResolution.value.set(width * dpr, height * dpr);
    pushUniforms.uResolution.value.set(width * dpr, height * dpr);

    const chosen = wanted();
    if (chosen !== shown) begin(chosen, chosen < -2 ? dialFigureNow() : null);
    if (shown !== publishedIndex) {
      // Made only when the figure changes: no string per frame.
      const plate = shown < -2 ? (figure?.index ?? -1) : shown;
      published = plate >= 0 ? figureItem(plate) : null;
      publishedIndex = shown;
      sceneStore.setState({ active: published });
    } else if (sceneStore.getState().active !== published) {
      sceneStore.setState({ active: published });
    }

    const scrub = scrubNow();
    const pending = takeNudge() ?? probe.take();
    // Read by scroll, the pen follows the reader alone: pushes wait.
    if (pending && motionOn() && scrub === null) push(pending);

    const step = Math.min(dt, 1 / 20);
    const live = motionOn();
    const f = after ?? figure;
    let moving = false;
    if (f && built) {
      const ink = after ? built.push : built.main;
      const uniforms = after ? pushUniforms : mainUniforms;
      if (scrub !== null && !after && live) {
        // Pen time is the reader's place in the story: the swing dies
        // as they read, and the pen lifts at the end.
        t = scrub * f.swings;
        uniforms.uHead.value = scrub * (ink.count - 1);
        const lift = scrub >= 0.995 ? 1 : 0;
        const gap = lift - lifted;
        lifted =
          Math.abs(gap) < 0.004 ? lift : lifted + gap * Math.min(1, step * 8);
        fade = 1;
        moving = lifted !== lift;
      } else if (!live) {
        // Motion turned off mid-figure: finish it at once, still.
        t = f.swings;
        fade = 0;
        lifted = 1;
        uniforms.uHead.value = ink.count;
      } else if (t < f.swings) {
        elapsed += step;
        const hurry = Math.min(
          1,
          Math.max(0, (elapsed - HURRY_FROM) / (HURRY_TO - HURRY_FROM))
        );
        const eased = hurry * hurry * (3 - 2 * hurry);
        const rate = RATE_START + (RATE_FAST - RATE_START) * eased;
        t = Math.min(f.swings, t + step * rate);
        uniforms.uHead.value = (t / f.swings) * (ink.count - 1);
        moving = true;
      } else {
        // The pen lifts, and what is left of the swing dies away.
        uniforms.uHead.value = ink.count;
        lifted = Math.min(1, lifted + step * 3);
        fade *= Math.exp(-step * STILL);
        t += step * RATE_START;
        if (fade < AT_REST) fade = 0;
        moving = fade > 0 || lifted < 1;
      }
      positionAt(f, t, at);
      pose(
        (at[0] ?? 0) * fade,
        (at[1] ?? 0) * fade,
        (at[2] ?? 0) * fade,
        (at[3] ?? 0) * fade
      );
    } else {
      pose(0, 0, 0, 0);
    }
    settle(moving);
  }

  return {
    root,
    attach,
    detach,
    frame: tick,
    inspect: () => ({
      built: built !== null,
      attached,
      children: root.children.length,
      shown,
      swings: t,
      drawing: t < ((after ?? figure)?.swings ?? 0),
      pushed: after !== null,
      fade,
      frames,
      head: mainUniforms.uHead.value,
      pushHead: pushUniforms.uHead.value,
    }),
    /** The traced line on the card, for tests. */
    ink: () => (built ? built.main.xy.subarray(0, built.main.count * 2) : null),
    dispose: detach,
  };
}

export type HarmonographWorld = ReturnType<typeof createHarmonographWorld>;

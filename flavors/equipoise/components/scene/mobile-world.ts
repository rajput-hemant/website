import { aloneModel, presentFor } from "@/flavors/equipoise/lib/mobile/alone";
import { ARM_SEGMENTS } from "@/flavors/equipoise/lib/mobile/elevation";
import {
  PUSH_EVENT,
  WEIGHT_EVENT,
} from "@/flavors/equipoise/lib/mobile/events";
import {
  FRAME_ASPECT,
  project,
  type Frame,
} from "@/flavors/equipoise/lib/mobile/frame";
import {
  decodeBoard,
  elementItem,
  itemElement,
  mobileModel,
  nearestAspect,
  type Board,
  type MobileModel,
} from "@/flavors/equipoise/lib/mobile/model";
import {
  advance,
  armPoint,
  createRig,
  grip,
  letGo,
  nudge,
  pose,
  push,
  snap,
  tipArms,
  type Rig,
} from "@/flavors/equipoise/lib/mobile/rig";
import { OUTLINE_POINTS } from "@/flavors/equipoise/lib/mobile/silhouette";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  LessDepth,
  Mesh,
  ShaderMaterial,
  ShapeUtils,
  Vector2,
  Vector3,
  type PerspectiveCamera,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { pointer } from "./pointer";

/** Rod widths in CSS pixels: the steel arms, the wires, a sheet's edge. */
const ARM_PX = 2.2;
const WIRE_PX = 1.1;
const EDGE_PX = 1.3;
/**
 * The sheet's gauge, in CSS pixels seen square: as a sheet turns edge on
 * its cut edge widens to show the steel's thickness (the sine of the turn).
 */
const GAUGE_PX = 3.2;
/** How far the pointer's breath of air carries, as a share of the frame. */
const AIR = 0.2;
/** Turn and swing given per frame's width the air moves, radians per second. */
const AIR_TURN = 1.6;
const AIR_SWING = 0.7;
/** A push: rates per frame's width dragged across a sheet. */
const PUSH = 8;
/** A push when a sheet is chosen by a tap or click: it turns, visibly. */
const TAP_PUSH = 1.6;
/** "Give it a push": every sheet, alternately one way and the other. */
const PUSH_ALL = 1.7;
/**
 * The camera: a few degrees of parallax under a fine pointer (radians at
 * the frame's edge), and on arrival it comes round from the side, so the
 * mobile shows its depth before it settles face on.
 */
const LOOK_YAW = 0.12;
const LOOK_PITCH = 0.06;
const ARRIVE_YAW = 0.42;
const ARRIVE_PITCH = 0.08;
/** The camera's spring, per second: critically damped. */
const LOOK_RATE = 2.6;
/** Unchosen sheets fade this far toward the wall (in linear light) while one is chosen. */
const DIM = 0.09;
/** After a push by hand, hovering does not choose for this long, ms. */
const PUSH_QUIET = 1800;
/**
 * The second tap that opens a chosen sheet on the index: within this long
 * of choosing it and this far from where the sheet is now (it may still be
 * turning), it counts as a tap on that sheet. ms, CSS px.
 */
const GRACE_MS = 1500;
const GRACE_PX = 56;
/** A tap on the wall this soon after choosing keeps the choice, ms. */
const PIN_HOLD = 2000;
/** A finger's tap that misses every sheet takes the nearest this close, CSS px. */
const TOUCH_REACH = 24;
/** Where the frame changes shape (styles.css `.eq-frame[data-layouts]`): lg. */
const WIDE_QUERY = "(width >= 64rem)";

const SHEET_VERTEX = /* glsl */ `
attribute vec3 paint;
attribute vec3 back;
attribute float focus;
varying vec3 vPaint;
varying vec3 vBack;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vFocus;
void main() {
  vPaint = paint;
  vBack = back;
  vFocus = focus;
  vNormal = normal;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * Painted sheet steel: a key light from high on the left over a gallery's
 * high ambient, the enamel's sheen (a tight highlight where the key glances
 * off it and a broad soft one), a little shade as a sheet turns edge on and
 * a lit rim at the edge-on moment. The front carries the status
 * colour; the back is painted by age, pale when new and darker with every
 * year. Unchosen sheets fade toward the wall while one is chosen.
 */
const SHEET_FRAGMENT = /* glsl */ `
uniform vec3 toLight;
uniform vec3 keyAt;
uniform float ambient;
uniform float sheen;
uniform float dim;
uniform vec3 wallTone;
varying vec3 vPaint;
varying vec3 vBack;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vFocus;
void main() {
  vec3 toEye = normalize(cameraPosition - vWorld);
  vec3 n = normalize(vNormal);
  float side = dot(n, toEye) >= 0.0 ? 1.0 : -1.0;
  n *= side;
  vec3 base = side > 0.0 ? vPaint : vBack;
  // The key is a lamp a few units off, not the sun: its angle and its fall
  // change across a sheet, so even a sheet square to you has a soft grade.
  vec3 toKey = keyAt - vWorld;
  float lit = max(dot(n, normalize(toKey)), 0.0);
  float fall = clamp(1.0 + 0.12 * (length(keyAt) - length(toKey)), 0.9, 1.1);
  vec3 color = base * (ambient + (1.0 - ambient) * lit) * fall;
  float graze = abs(dot(n, toEye));
  color *= mix(0.72, 1.0, smoothstep(0.0, 0.7, graze));
  vec3 halfway = normalize(toLight + toEye);
  float facingLight = max(dot(n, halfway), 0.0);
  // Baked enamel: a tight highlight where the key glances off it, a broad
  // soft one across the sheet, and a lit rim as it turns edge on.
  color += sheen * pow(facingLight, 60.0);
  color += 0.4 * sheen * pow(facingLight, 9.0);
  color += 0.5 * sheen * pow(1.0 - graze, 4.0);
  color = mix(color, wallTone, dim * (1.0 - vFocus));
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

const ROD_VERTEX = /* glsl */ `
attribute vec3 tone;
attribute vec2 rib;
varying vec3 vTone;
varying vec2 vRib;
void main() {
  vTone = tone;
  vRib = rib;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Wire and steel in ink, with the light running along the round of the
 * rod (`rib`: across the ribbon, -1 to 1, and whether it is steel); a
 * sheet's cut edge a shade darker than its paint.
 */
const ROD_FRAGMENT = /* glsl */ `
uniform float glint;
varying vec3 vTone;
varying vec2 vRib;
void main() {
  float round = 1.0 - smoothstep(0.0, 0.7, abs(vRib.x + 0.25));
  vec3 color = mix(vTone, vec3(1.0), glint * vRib.y * round);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

/** Carries every point along the light onto the wall behind. */
const SHADOW_VERTEX = /* glsl */ `
uniform vec3 light;
uniform float wall;
void main() {
  vec3 p = position;
  p += light * ((wall - p.z) / light.z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const SHADOW_FRAGMENT = /* glsl */ `
uniform vec3 tint;
uniform float alpha;
void main() {
  gl_FragColor = vec4(tint, alpha);
  #include <colorspace_fragment>
}
`;

const PAINT_TOKENS = {
  red: "--color-paint-red",
  blue: "--color-paint-blue",
  yellow: "--color-paint-yellow",
  black: "--color-paint-black",
  white: "--color-paint-white",
};

type Built = {
  key: string;
  model: MobileModel;
  rig: Rig;
  /** The model's frame, with this view's aspect. */
  view: Frame;
  sheets: BufferGeometry;
  rods: BufferGeometry;
  sheetPositions: Float32Array;
  sheetNormals: Float32Array;
  paint: Float32Array;
  back: Float32Array;
  focus: Float32Array;
  rodPositions: Float32Array;
  rodTone: Float32Array;
  /** First vertex of each element's outline in the sheet buffer. */
  firstVertex: Int32Array;
  /** Rest position of each sheet's hole in the frame, u and v. */
  restU: Float64Array;
  restV: Float64Array;
  /** Rest position of every node's middle in the frame, for the air. */
  nodeU: Float64Array;
  nodeV: Float64Array;
  /** Segments (x0 y0 z0 x1 y1 z1 width) before they become ribbons. */
  segments: Float64Array;
  segmentCount: number;
  meshes: Mesh[];
  /** Each element's scene item id (`el:<n>`), made once. */
  items: string[];
  /** Which frame shape this layout was hung for, as an index into the board's. */
  layout: number;
  /** 1 while a leaf hangs, 0 once its tool is taken off (a sheet alone). */
  leafOn: Uint8Array;
  /** The off list the tips were solved for. */
  offKey: string;
};

/**
 * The mobile, in plain three.js: one draw for every sheet, one for every
 * wire and arm (camera-facing ribbons), and the same two again as shadows
 * on the wall. Geometry is built once per set of projects; each frame only
 * rewrites positions in place. `attach` subscribes, `detach` unsubscribes
 * and frees the GPU side, so a remount starts clean.
 */
/** How dark a sheet's back is painted for its years in the collection. */
const backShade = (span: number) => 0.12 + 0.68 * Math.min(1, span / 8);

/** Writes one rod segment (two ends and a width in px); returns the next slot. */
function segment(
  out: Float64Array,
  s: number,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  px: number
): number {
  const o = s * 7;
  out[o] = x0;
  out[o + 1] = y0;
  out[o + 2] = z0;
  out[o + 3] = x1;
  out[o + 4] = y1;
  out[o + 5] = z1;
  out[o + 6] = px;
  return s + 1;
}

export function createMobileWorld() {
  const root = new Group();
  const tint = new Color();
  const wallTone = new Color();
  const wall = { value: -1 };
  const alpha = { value: 0.12 };
  const dim = { value: 0 };
  const sheen = { value: 0.11 };
  const sheetMaterial = new ShaderMaterial({
    vertexShader: SHEET_VERTEX,
    fragmentShader: SHEET_FRAGMENT,
    side: DoubleSide,
    uniforms: {
      toLight: { value: new Vector3(-0.17, 0.24, 1).normalize() },
      keyAt: {
        value: new Vector3(-0.17, 0.24, 1).normalize().multiplyScalar(4),
      },
      ambient: { value: 0.66 },
      sheen,
      dim,
      wallTone: { value: wallTone },
    },
  });
  const glint = { value: 0.3 };
  const rodMaterial = new ShaderMaterial({
    vertexShader: ROD_VERTEX,
    fragmentShader: ROD_FRAGMENT,
    side: DoubleSide,
    uniforms: { glint },
  });
  const shadowMaterial = new ShaderMaterial({
    vertexShader: SHADOW_VERTEX,
    fragmentShader: SHADOW_FRAGMENT,
    side: DoubleSide,
    transparent: true,
    depthWrite: true,
    depthFunc: LessDepth,
    uniforms: {
      light: { value: new Vector3(0.17, -0.24, -1) },
      wall,
      tint: { value: tint },
      alpha,
    },
  });

  let built: Built | null = null;
  let attached = false;
  let board = decodeBoard(null);
  let boardKey = "";
  let route: string | null = null;
  /** The projects on the board, without the selection: what geometry depends on. */
  let sourcesKey = "";
  let hoveredItem = -1;
  let hoverSheet = -1;
  let selected = -1;
  /** A sheet chosen by a tap or click on the index, held until another. */
  let pinned = -1;
  /** When it was chosen, ms. */
  let pinnedAt = Number.NEGATIVE_INFINITY;
  /**
   * Whether the page shows the frame's wide shape. With two shapes the CSS
   * picks one by the lg breakpoint and so do the labels; the scene hangs
   * the same one, and hangs it again when the breakpoint is crossed.
   */
  let wideQuery: MediaQueryList | null = null;
  let wide = false;
  const onWide = (event: MediaQueryListEvent) => {
    wide = event.matches;
    kick();
  };
  let shadows = true;
  let arrived = false;
  /** The press the scene has seen, and the leaf it landed on. */
  let seenPress = 0;
  let pressedLeaf = -1;
  let testedAt = -1;
  let tags: (HTMLElement | null)[] = [];
  let tagU = new Float64Array(0);
  let tagV = new Float64Array(0);
  let cursor = "";
  /** The camera's orbit about the mobile, and its rates. */
  const look = { yaw: 0, pitch: 0, yawV: 0, pitchV: 0 };
  let camera: PerspectiveCamera | null = null;
  const probe = new Vector3();
  /** Whether the frame is marked as moving (labels' leaders fade). */
  let markedMoving = false;
  let hungHost: HTMLElement | null = null;
  let hungLayout = -1;
  let markedHost: HTMLElement | null = null;
  let dimTarget = 0;
  /** When the last push by hand was given, ms. */
  let pushedAt = Number.NEGATIVE_INFINITY;
  let focusOf = -2;
  const scratch = new Color();
  const shade = new Color();
  const point = { u: 0, v: 0 };
  const centre = { u: 0, v: 0 };
  const along = { x: 0, y: 0, z: 0 };
  let offStore = () => {};
  let offTheme = () => {};

  function paintColors() {
    const b = built;
    if (!b) return;
    const style = (token: string, fallback: string) =>
      scratch.setStyle(tokenColor(token, fallback));
    style("--color-paint-white", "#fbfaf6");
    const white = { r: scratch.r, g: scratch.g, b: scratch.b };
    style("--color-paint-black", "#151514");
    const black = { r: scratch.r, g: scratch.g, b: scratch.b };
    style("--color-paint-black-edge", "#151514");
    const blackEdge = { r: scratch.r, g: scratch.g, b: scratch.b };
    const dark = document.documentElement.dataset.theme === "dark";
    style("--color-scene-ink", "#141413");
    const ink = { r: scratch.r, g: scratch.g, b: scratch.b };
    // The rods: wires and arms first, in ink.
    const nodes = b.model.mobile.nodes;
    const arms = nodes.filter((n) => n.kind === "arm").length;
    const steel = nodes.length + arms * ARM_SEGMENTS;
    for (let k = 0; k < steel * 4; k++) {
      b.rodTone[k * 3] = ink.r;
      b.rodTone[k * 3 + 1] = ink.g;
      b.rodTone[k * 3 + 2] = ink.b;
    }
    b.model.elements.forEach((el, n) => {
      style(PAINT_TOKENS[el.paint], "#888888");
      const first = b.firstVertex[el.index] ?? 0;
      const t = backShade(el.span);
      shade.setRGB(
        white.r + (black.r - white.r) * t,
        white.g + (black.g - white.g) * t,
        white.b + (black.b - white.b) * t
      );
      for (let k = 0; k < OUTLINE_POINTS; k++) {
        const o = (first + k) * 3;
        b.paint[o] = scratch.r;
        b.paint[o + 1] = scratch.g;
        b.paint[o + 2] = scratch.b;
        b.back[o] = shade.r;
        b.back[o + 1] = shade.g;
        b.back[o + 2] = shade.b;
      }
      // The cut edge: a shade under the paint; white and black keep the
      // ink edge (after hours a black sheet's edge is the light on it).
      const edge =
        el.paint === "white"
          ? ink
          : el.paint === "black"
            ? dark
              ? blackEdge
              : black
            : { r: scratch.r * 0.62, g: scratch.g * 0.62, b: scratch.b * 0.62 };
      for (let k = 0; k < OUTLINE_POINTS * 4; k++) {
        const o = ((steel + n * OUTLINE_POINTS) * 4 + k) * 3;
        b.rodTone[o] = edge.r;
        b.rodTone[o + 1] = edge.g;
        b.rodTone[o + 2] = edge.b;
      }
    });
    b.sheets.getAttribute("paint").needsUpdate = true;
    b.sheets.getAttribute("back").needsUpdate = true;
    b.rods.getAttribute("tone").needsUpdate = true;
    style("--color-scene-shadow", "#000000");
    tint.copy(scratch);
    style("--color-wall", "#ece8de");
    wallTone.copy(scratch);
    // After hours a black shadow on a dark wall reads as another black
    // sheet; it is fainter there, a pool of shade rather than a shape.
    alpha.value = dark ? 0.12 : 0.1;
    sheen.value = dark ? 0.07 : 0.11;
    // Light ink after hours needs less to catch the light.
    glint.value = dark ? 0.22 : 0.3;
    kick();
  }

  function free() {
    if (!built) return;
    for (const mesh of built.meshes) root.remove(mesh);
    built.sheets.dispose();
    built.rods.dispose();
    built = null;
  }

  /** The model for the board, hung for the frame shape nearest `aspect`. */
  function modelFor(b: Board, aspect: number): MobileModel {
    if (b.alone) {
      const [source] = b.sources;
      if (source) {
        return aloneModel(
          { ...source, name: "" },
          b.alone.newest,
          b.alone.tools,
          aspect
        );
      }
    }
    return mobileModel(b.sources, aspect);
  }

  function build(key: string, aspect: number, layout: number) {
    free();
    const model = modelFor(board, aspect);
    const { elements, mobile } = model;
    const rig = createRig(mobile);
    const leaves = elements.length;
    const vertexCount = leaves * OUTLINE_POINTS;
    const sheetPositions = new Float32Array(vertexCount * 3);
    const sheetNormals = new Float32Array(vertexCount * 3);
    const paint = new Float32Array(vertexCount * 3);
    const back = new Float32Array(vertexCount * 3);
    const focus = new Float32Array(vertexCount).fill(1);
    const firstVertex = new Int32Array(leaves);
    const indices: number[] = [];
    elements.forEach((el, n) => {
      const first = n * OUTLINE_POINTS;
      firstVertex[el.index] = first;
      const contour: Vector2[] = [];
      for (let k = 0; k < OUTLINE_POINTS; k++) {
        contour.push(
          new Vector2(el.outline[k * 2] ?? 0, el.outline[k * 2 + 1] ?? 0)
        );
      }
      for (const triangle of ShapeUtils.triangulateShape(contour, [])) {
        for (const corner of triangle) indices.push(first + corner);
      }
    });
    const sheets = new BufferGeometry();
    sheets.setAttribute(
      "position",
      new BufferAttribute(sheetPositions, 3).setUsage(DynamicDrawUsage)
    );
    sheets.setAttribute(
      "normal",
      new BufferAttribute(sheetNormals, 3).setUsage(DynamicDrawUsage)
    );
    sheets.setAttribute("paint", new BufferAttribute(paint, 3));
    sheets.setAttribute("back", new BufferAttribute(back, 3));
    sheets.setAttribute("focus", new BufferAttribute(focus, 1));
    sheets.setIndex(indices);

    const arms = mobile.nodes.filter((n) => n.kind === "arm").length;
    const segmentCount =
      mobile.nodes.length + arms * ARM_SEGMENTS + leaves * OUTLINE_POINTS;
    const rodPositions = new Float32Array(segmentCount * 4 * 3);
    const rodTone = new Float32Array(segmentCount * 4 * 3);
    // Across each ribbon (-1, 1, -1, 1, as `writeRods` lays its corners)
    // and whether it is steel (wires and arms come first) or a sheet's edge.
    const steelCount = mobile.nodes.length + arms * ARM_SEGMENTS;
    const rodRib = new Float32Array(segmentCount * 4 * 2);
    const rodIndex: number[] = [];
    for (let s = 0; s < segmentCount; s++) {
      const v = s * 4;
      rodIndex.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
      const steel = s < steelCount ? 1 : 0;
      for (let c = 0; c < 4; c++) {
        rodRib[(v + c) * 2] = c % 2 === 0 ? -1 : 1;
        rodRib[(v + c) * 2 + 1] = steel;
      }
    }
    const rods = new BufferGeometry();
    rods.setAttribute(
      "position",
      new BufferAttribute(rodPositions, 3).setUsage(DynamicDrawUsage)
    );
    rods.setAttribute("tone", new BufferAttribute(rodTone, 3));
    rods.setAttribute("rib", new BufferAttribute(rodRib, 2));
    rods.setIndex(rodIndex);

    const sheetMesh = new Mesh(sheets, sheetMaterial);
    const rodMesh = new Mesh(rods, rodMaterial);
    const sheetShadow = new Mesh(sheets, shadowMaterial);
    const rodShadow = new Mesh(rods, shadowMaterial);
    const meshes = [sheetShadow, rodShadow, rodMesh, sheetMesh];
    meshes.forEach((mesh, order) => {
      // Positions move every frame; the mobile always fills its frame.
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      root.add(mesh);
    });
    sheetShadow.visible = shadows;
    rodShadow.visible = shadows;
    wall.value = model.frame.wall;

    const restU = new Float64Array(leaves);
    const restV = new Float64Array(leaves);
    for (const el of elements) {
      const leaf = mobile.leafOf[el.index] ?? -1;
      project(
        model.frame,
        model.rig.hole[leaf * 3] ?? 0,
        model.rig.hole[leaf * 3 + 1] ?? 0,
        model.rig.hole[leaf * 3 + 2] ?? 0,
        point
      );
      restU[el.index] = point.u;
      restV[el.index] = point.v;
    }
    const nodeU = new Float64Array(mobile.nodes.length);
    const nodeV = new Float64Array(mobile.nodes.length);
    mobile.nodes.forEach((node, i) => {
      project(
        model.frame,
        model.rig.hole[i * 3] ?? 0,
        (model.rig.hole[i * 3 + 1] ?? 0) - node.depth * 0.3,
        model.rig.hole[i * 3 + 2] ?? 0,
        point
      );
      nodeU[i] = point.u;
      nodeV[i] = point.v;
    });

    built = {
      key,
      model,
      rig,
      view: { ...model.frame },
      sheets,
      rods,
      sheetPositions,
      sheetNormals,
      paint,
      back,
      focus,
      rodPositions,
      rodTone,
      firstVertex,
      restU,
      restV,
      nodeU,
      nodeV,
      segments: new Float64Array(segmentCount * 7),
      segmentCount,
      meshes,
      items: elements.map((el) => elementItem(el.index)),
      layout,
      leafOn: new Uint8Array(mobile.nodes.length).fill(1),
      offKey: "",
    };
    applyOff(built);
    paintColors();
    findTags(leaves);
    focusOf = -2;
    // Just hung: the whole turns, and the camera comes round from the side,
    // and both settle in a few seconds.
    if (motionOn() && !arrived && mobile.nodes.length > 0) {
      nudge(rig, 0, 0.9, 0.06, -0.1);
      look.yaw = ARRIVE_YAW;
      look.pitch = ARRIVE_PITCH;
    }
    arrived = true;
  }

  /**
   * The tools taken off a sheet hung alone: their weights leave, and every
   * arm springs toward the tip the remaining loads give it.
   */
  function applyOff(b: Built) {
    const off = board.alone?.off ?? [];
    const key = off.join(",");
    if (key === b.offKey) return;
    b.offKey = key;
    b.leafOn = presentFor(b.model, board.alone ? off : []);
    const on = b.leafOn;
    tipArms(b.rig, b.model.mobile, (leaf) => on[leaf] === 1);
    if (!motionOn()) snap(b.rig, b.model.mobile);
    kick();
  }

  /** A push across the whole mobile, from the page's button. */
  function pushAll() {
    const b = built;
    if (!b || !motionOn()) return;
    b.model.elements.forEach((el, n) => {
      const leaf = b.model.mobile.leafOf[el.index] ?? -1;
      if (leaf >= 0) {
        push(b.rig, b.model.mobile, leaf, n % 2 ? PUSH_ALL : -PUSH_ALL, 0.4);
      }
    });
    kick();
  }

  /** The page's HTML labels, which the scene moves with their sheets. */
  function findTags(count: number) {
    tags = Array.from({ length: count }, () => null);
    tagU = new Float64Array(count);
    tagV = new Float64Array(count);
    const layout = built ? String(built.layout) : "0";
    for (const el of document.querySelectorAll<HTMLElement>("[data-eq-tag]")) {
      const own = el.dataset.eqLayout;
      if (own !== undefined && own !== layout) continue;
      const n = Number(el.dataset.eqTag);
      if (Number.isInteger(n) && n >= 0 && n < count) {
        tags[n] = el;
        el.style.translate = "";
      }
    }
  }

  function readStore() {
    const state = sceneStore.getState();
    const nextKey = state.board ?? "";
    if (nextKey !== boardKey) {
      boardKey = nextKey;
      board = decodeBoard(state.board);
      sourcesKey = JSON.stringify([
        board.sources,
        board.aspects,
        board.alone?.tools ?? null,
        board.alone?.newest ?? null,
      ]);
      if (built && built.key === sourcesKey) applyOff(built);
      // Same projects, another page: keep the mobile, refind the labels.
      if (built) findTags(built.model.elements.length);
    }
    // Home and the projects index hang the same board: the page changed
    // under an identical key, so its labels are new elements too.
    if (state.route !== route) {
      route = state.route;
      pinned = -1;
      if (built) findTags(built.model.elements.length);
    }
    hoveredItem = itemElement(state.hovered);
    const wantShadows = state.tier === 2;
    if (wantShadows !== shadows) {
      shadows = wantShadows;
      if (built) {
        const [sheetShadow, rodShadow] = built.meshes;
        if (sheetShadow) sheetShadow.visible = shadows;
        if (rodShadow) rodShadow.visible = shadows;
      }
    }
    kick();
  }

  function attach() {
    if (attached) return;
    attached = true;
    offStore = sceneStore.subscribe((s, prev) => {
      if (
        s.board !== prev.board ||
        s.route !== prev.route ||
        s.hovered !== prev.hovered ||
        s.tier !== prev.tier
      ) {
        readStore();
      }
    });
    offTheme = watchTheme(paintColors);
    addEventListener(PUSH_EVENT, pushAll);
    // Without media queries (a test document) the narrow layout hangs.
    wideQuery =
      typeof matchMedia === "function" ? matchMedia(WIDE_QUERY) : null;
    wide = wideQuery?.matches ?? false;
    wideQuery?.addEventListener("change", onWide);
    readStore();
  }

  function detach() {
    if (!attached) return;
    attached = false;
    if (built) letGo(built.rig);
    offStore();
    offTheme();
    removeEventListener(PUSH_EVENT, pushAll);
    wideQuery?.removeEventListener("change", onWide);
    wideQuery = null;
    offStore = () => {};
    offTheme = () => {};
    if (pointer.host) pointer.host.style.cursor = "";
    cursor = "";
    markedHost?.removeAttribute("data-eq-moving");
    markedHost = null;
    markedMoving = false;
    hungHost?.removeAttribute("data-eq-hung");
    hungHost = null;
    hungLayout = -1;
    camera = null;
    look.yaw = 0;
    look.pitch = 0;
    look.yawV = 0;
    look.pitchV = 0;
    dim.value = 0;
    for (const tag of tags) if (tag) tag.style.translate = "";
    tags = [];
    free();
    // Programs too: three compiles them again if this world is attached again.
    sheetMaterial.dispose();
    rodMaterial.dispose();
    shadowMaterial.dispose();
    boardKey = "";
    sourcesKey = "";
    route = null;
    selected = -1;
    pinned = -1;
    pinnedAt = Number.NEGATIVE_INFINITY;
    arrived = false;
  }

  /**
   * The frame position of a world point through the live camera (which
   * orbits for parallax), or the model's resting camera before the first
   * frame.
   */
  function toFrame(
    b: Built,
    x: number,
    y: number,
    z: number,
    out: { u: number; v: number }
  ) {
    if (!camera) {
      project(b.view, x, y, z, out);
      return;
    }
    probe.set(x, y, z).project(camera);
    out.u = (probe.x + 1) / 2;
    out.v = (1 - probe.y) / 2;
  }

  /** Which sheet is under the pointer now, from the live outlines. */
  function sheetUnderPointer(b: Built, tapped: boolean): number {
    if (!pointer.inside && !tapped) return -1;
    const hit = sheetAt(b, pointer.u, pointer.v);
    // On a phone some sheets are a fingertip wide: a tap just beside one
    // still takes it.
    if (hit < 0 && tapped && pointer.touch) {
      return sheetNear(b, pointer.u, pointer.v, TOUCH_REACH);
    }
    return hit;
  }

  /** The frame position of sheet `index`'s centre now, into `centre`. */
  function sheetCentre(b: Built, index: number) {
    const first = b.firstVertex[index] ?? 0;
    let su = 0;
    let sv = 0;
    for (let k = 0; k < OUTLINE_POINTS; k++) {
      const o = (first + k) * 3;
      toFrame(
        b,
        b.sheetPositions[o] ?? 0,
        b.sheetPositions[o + 1] ?? 0,
        b.sheetPositions[o + 2] ?? 0,
        point
      );
      su += point.u;
      sv += point.v;
    }
    centre.u = su / OUTLINE_POINTS;
    centre.v = sv / OUTLINE_POINTS;
  }

  /** CSS px from frame point (u, v) to sheet `index`'s centre now. */
  function pxToSheet(b: Built, index: number, u: number, v: number) {
    const rect = pointer.host?.getBoundingClientRect();
    if (!rect) return Number.POSITIVE_INFINITY;
    sheetCentre(b, index);
    return Math.hypot(
      (centre.u - u) * rect.width,
      (centre.v - v) * rect.height
    );
  }

  /** The hanging sheet whose centre is nearest (u, v), within `reach` px; -1 if none. */
  function sheetNear(b: Built, u: number, v: number, reach: number) {
    let best = -1;
    let bestD = reach;
    for (const el of b.model.elements) {
      if (b.leafOn[b.model.mobile.leafOf[el.index] ?? -1] !== 1) continue;
      const d = pxToSheet(b, el.index, u, v);
      if (d <= bestD) {
        bestD = d;
        best = el.index;
      }
    }
    return best;
  }

  /** Which sheet covers the frame point (u, v), from the live outlines. */
  function sheetAt(b: Built, u: number, v: number): number {
    let hit = -1;
    for (let n = 0; n < b.model.elements.length; n++) {
      const el = b.model.elements[n];
      if (!el) continue;
      if (b.leafOn[b.model.mobile.leafOf[el.index] ?? -1] !== 1) continue;
      const first = b.firstVertex[el.index] ?? 0;
      let inside = false;
      let pu = 0;
      let pv = 0;
      for (let k = 0; k <= OUTLINE_POINTS; k++) {
        const o = (first + (k % OUTLINE_POINTS)) * 3;
        toFrame(
          b,
          b.sheetPositions[o] ?? 0,
          b.sheetPositions[o + 1] ?? 0,
          b.sheetPositions[o + 2] ?? 0,
          point
        );
        if (k > 0 && pv > v !== point.v > v) {
          const x = pu + ((v - pv) / (point.v - pv)) * (point.u - pu);
          if (u < x) inside = !inside;
        }
        pu = point.u;
        pv = point.v;
      }
      if (inside) hit = el.index;
    }
    return hit;
  }

  function writeSheets(b: Built) {
    const { model, rig } = b;
    for (let n = 0; n < model.elements.length; n++) {
      const el = model.elements[n];
      if (!el) continue;
      const leaf = model.mobile.leafOf[el.index] ?? -1;
      if (leaf < 0) continue;
      // A weight taken off: nothing on its hook.
      const k = b.leafOn[leaf] === 1 ? 1 : 0;
      const hx = rig.hole[leaf * 3] ?? 0;
      const hy = rig.hole[leaf * 3 + 1] ?? 0;
      const hz = rig.hole[leaf * 3 + 2] ?? 0;
      const o9 = leaf * 9;
      const xx = rig.body[o9] ?? 1;
      const xy = rig.body[o9 + 1] ?? 0;
      const xz = rig.body[o9 + 2] ?? 0;
      const yx = rig.body[o9 + 3] ?? 0;
      const yy = rig.body[o9 + 4] ?? 1;
      const yz = rig.body[o9 + 5] ?? 0;
      const nx = rig.body[o9 + 6] ?? 0;
      const ny = rig.body[o9 + 7] ?? 0;
      const nz = rig.body[o9 + 8] ?? 1;
      const first = b.firstVertex[el.index] ?? 0;
      for (let p = 0; p < OUTLINE_POINTS; p++) {
        const lx = (el.outline[p * 2] ?? 0) * k;
        const ly = (el.outline[p * 2 + 1] ?? 0) * k;
        const o = (first + p) * 3;
        b.sheetPositions[o] = hx + xx * lx + yx * ly;
        b.sheetPositions[o + 1] = hy + xy * lx + yy * ly;
        b.sheetPositions[o + 2] = hz + xz * lx + yz * ly;
        b.sheetNormals[o] = nx;
        b.sheetNormals[o + 1] = ny;
        b.sheetNormals[o + 2] = nz;
      }
    }
    b.sheets.getAttribute("position").needsUpdate = true;
    b.sheets.getAttribute("normal").needsUpdate = true;
  }

  function writeRods(
    b: Built,
    perPx: number,
    cx: number,
    cy: number,
    camZ: number
  ) {
    const { model, rig, segments } = b;
    let s = 0;
    const nodes = model.mobile.nodes;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (!node) continue;
      const hx = rig.hole[i * 3] ?? 0;
      const hy = rig.hole[i * 3 + 1] ?? 0;
      const hz = rig.hole[i * 3 + 2] ?? 0;
      const top = node.parent < 0 ? hy + 100 : (rig.anchor[i * 3 + 1] ?? 0);
      s = segment(
        segments,
        s,
        rig.anchor[i * 3] ?? 0,
        top,
        rig.anchor[i * 3 + 2] ?? 0,
        hx,
        hy,
        hz,
        WIRE_PX
      );
      if (node.kind !== "arm") continue;
      const length = node.left + node.right;
      armPoint(rig, i, -node.left, along);
      for (let k = 1; k <= ARM_SEGMENTS; k++) {
        const x0 = along.x;
        const y0 = along.y;
        const z0 = along.z;
        armPoint(rig, i, -node.left + (length * k) / ARM_SEGMENTS, along);
        s = segment(segments, s, x0, y0, z0, along.x, along.y, along.z, ARM_PX);
      }
    }
    for (let n = 0; n < model.elements.length; n++) {
      const el = model.elements[n];
      if (!el) continue;
      const first = b.firstVertex[el.index] ?? 0;
      // The steel's gauge shows as the sheet turns from you.
      const leaf = model.mobile.leafOf[el.index] ?? -1;
      const o9 = leaf * 9;
      const hx = rig.hole[leaf * 3] ?? 0;
      const hy = rig.hole[leaf * 3 + 1] ?? 0;
      const hz = rig.hole[leaf * 3 + 2] ?? 0;
      const ex = cx - hx;
      const ey = cy - hy;
      const ez = camZ - hz;
      const facing =
        Math.abs(
          (rig.body[o9 + 6] ?? 0) * ex +
            (rig.body[o9 + 7] ?? 0) * ey +
            (rig.body[o9 + 8] ?? 1) * ez
        ) / (Math.hypot(ex, ey, ez) || 1);
      const edgePx =
        EDGE_PX + GAUGE_PX * Math.sqrt(Math.max(0, 1 - facing * facing));
      for (let k = 0; k < OUTLINE_POINTS; k++) {
        const a = (first + k) * 3;
        const c = (first + ((k + 1) % OUTLINE_POINTS)) * 3;
        const p = b.sheetPositions;
        s = segment(
          segments,
          s,
          p[a] ?? 0,
          p[a + 1] ?? 0,
          p[a + 2] ?? 0,
          p[c] ?? 0,
          p[c + 1] ?? 0,
          p[c + 2] ?? 0,
          edgePx
        );
      }
    }
    // Ribbons that face the camera, a set number of pixels wide.
    const out = b.rodPositions;
    for (let k = 0; k < b.segmentCount; k++) {
      const o = k * 7;
      const x0 = segments[o] ?? 0;
      const y0 = segments[o + 1] ?? 0;
      const z0 = segments[o + 2] ?? 0;
      const x1 = segments[o + 3] ?? 0;
      const y1 = segments[o + 4] ?? 0;
      const z1 = segments[o + 5] ?? 0;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const dz = z1 - z0;
      const vx = cx - (x0 + x1) / 2;
      const vy = cy - (y0 + y1) / 2;
      const vz = camZ - (z0 + z1) / 2;
      let sx = dy * vz - dz * vy;
      let sy = dz * vx - dx * vz;
      let sz = dx * vy - dy * vx;
      const len = Math.hypot(sx, sy, sz) || 1;
      const half =
        ((segments[o + 6] ?? 1) * perPx * Math.hypot(vx, vy, vz)) / 2;
      sx = (sx / len) * half;
      sy = (sy / len) * half;
      sz = (sz / len) * half;
      const p = k * 12;
      out[p] = x0 - sx;
      out[p + 1] = y0 - sy;
      out[p + 2] = z0 - sz;
      out[p + 3] = x0 + sx;
      out[p + 4] = y0 + sy;
      out[p + 5] = z0 + sz;
      out[p + 6] = x1 - sx;
      out[p + 7] = y1 - sy;
      out[p + 8] = z1 - sz;
      out[p + 9] = x1 + sx;
      out[p + 10] = y1 + sy;
      out[p + 11] = z1 + sz;
    }
    b.rods.getAttribute("position").needsUpdate = true;
  }

  function moveTags(b: Built) {
    const { model, rig } = b;
    for (let n = 0; n < model.elements.length; n++) {
      const el = model.elements[n];
      if (!el) continue;
      const tag = tags[el.index];
      if (!tag) continue;
      if (!tag.isConnected) {
        // The page was replaced under us: find its labels and move on.
        findTags(model.elements.length);
        return;
      }
      const leaf = model.mobile.leafOf[el.index] ?? -1;
      toFrame(
        b,
        rig.hole[leaf * 3] ?? 0,
        rig.hole[leaf * 3 + 1] ?? 0,
        rig.hole[leaf * 3 + 2] ?? 0,
        point
      );
      const du = point.u - (b.restU[el.index] ?? 0);
      const dv = point.v - (b.restV[el.index] ?? 0);
      if (
        Math.abs(du - (tagU[el.index] ?? 0)) < 4e-4 &&
        Math.abs(dv - (tagV[el.index] ?? 0)) < 4e-4
      ) {
        continue;
      }
      tagU[el.index] = du;
      tagV[el.index] = dv;
      tag.style.translate =
        Math.abs(du) < 4e-4 && Math.abs(dv) < 4e-4
          ? ""
          : `${(du * 100).toFixed(2)}cqw ${(dv * 100).toFixed(2)}cqh`;
    }
  }

  /**
   * The hand on the mobile. Pressed on a sheet, the movement since the last
   * frame is a push on it that travels up its branch; pressed on the wall,
   * or only passing over, it is a breath of air on whatever hangs near the
   * pointer, falling off with distance. Movement is summed per event (see
   * pointer.ts), so the size of a push is the size of the gesture, however
   * the frames fall.
   */
  function stir(b: Built) {
    if (pointer.presses !== seenPress) {
      seenPress = pointer.presses;
      const hit = sheetAt(b, pointer.downU, pointer.downV);
      pressedLeaf = hit >= 0 ? (b.model.mobile.leafOf[hit] ?? -1) : -1;
    }
    // A sheet pressed is held: it follows the hand on its wire, and the
    // arm it hangs from rocks, until it is let go with the speed it has.
    if (pointer.down && pressedLeaf >= 0) {
      const perV = 2 * b.view.tan * b.view.distance;
      const perU = perV * b.view.aspect;
      const du = pointer.u - pointer.downU;
      const dv = pointer.v - pointer.downV;
      grip(b.rig, b.model.mobile, pressedLeaf, du * perU, dv * perV);
      if (pointer.pushU !== 0 || pointer.pushV !== 0) {
        pushedAt = performance.now();
      }
      pointer.pushU = 0;
      pointer.pushV = 0;
    } else if (b.rig.held >= 0) {
      letGo(b.rig);
    }
    const pu = pointer.pushU;
    const pv = pointer.pushV;
    const au = pointer.airU;
    const av = pointer.airV;
    pointer.pushU = 0;
    pointer.pushV = 0;
    pointer.airU = 0;
    pointer.airV = 0;
    if (pu !== 0 || pv !== 0) {
      // A quick gesture pushes harder than a slow one of the same length.
      const speed = Math.hypot(pointer.vu, pointer.vv);
      const snap = Math.min(1.6, Math.max(0.7, speed / 1.5));
      if (pressedLeaf >= 0) {
        pushedAt = performance.now();
        push(
          b.rig,
          b.model.mobile,
          pressedLeaf,
          PUSH * pu * snap,
          PUSH * pv * snap
        );
      } else {
        breathe(b, pu * 2, pv * 2);
      }
    }
    if (au !== 0 || av !== 0) breathe(b, au, av);
  }

  /** Air moved by (du, dv) frames at the pointer, on what hangs near it. */
  function breathe(b: Built, du: number, dv: number) {
    for (let i = 0; i < b.rig.count; i++) {
      const ou = (b.nodeU[i] ?? 0) - pointer.u;
      const ov = (b.nodeV[i] ?? 0) - pointer.v;
      const w = Math.exp(-(ou * ou + ov * ov) / (AIR * AIR));
      if (w < 0.02) continue;
      const side = ov > 0 ? 1 : -1;
      nudge(
        b.rig,
        i,
        AIR_TURN * du * w * side,
        AIR_SWING * 0.6 * dv * w,
        -AIR_SWING * du * w
      );
    }
  }

  /**
   * A click or tap on the mobile. On the index the first chooses a sheet
   * (it turns to you and its label shows) and a second on the same sheet
   * opens it; elsewhere a sheet opens at once. On a sheet hung alone, a
   * weight is taken off (or hung back) and the sheet itself takes a push.
   */
  function choose(b: Built, hit: number) {
    const el = b.model.elements[hit];
    const leaf = hit >= 0 ? (b.model.mobile.leafOf[hit] ?? -1) : -1;
    if (board.alone) {
      if (hit > 0) {
        dispatchEvent(new CustomEvent(WEIGHT_EVENT, { detail: hit - 1 }));
      } else if (leaf >= 0) {
        push(b.rig, b.model.mobile, leaf, TAP_PUSH, 0);
      }
      kick();
      return;
    }
    if (route === "projects") {
      const now = performance.now();
      // The second tap may land beside the chosen sheet, which can still
      // be turning to face you: near it and soon after, it is that sheet.
      const target =
        pinned >= 0 &&
        hit !== pinned &&
        now - pinnedAt < GRACE_MS &&
        pxToSheet(b, pinned, pointer.u, pointer.v) <= GRACE_PX
          ? pinned
          : hit;
      const chosen = b.model.elements[target];
      if (!chosen) {
        // A miss on the wall clears the choice, unless it was just made.
        if (now - pinnedAt >= PIN_HOLD) pinned = -1;
      } else if (
        target === pinned ||
        (target === hoverSheet && target === selected)
      ) {
        sceneStore
          .getState()
          .navigate?.(`/projects/${encodeURIComponent(chosen.slug)}`);
      } else {
        // No push: the turn to face you is the answer, and a push would
        // swing the sheet out from under the second tap.
        pinned = target;
        pinnedAt = now;
      }
      kick();
      return;
    }
    if (route === "work") {
      // The register's mobile: a sheet takes a push, and its card is found.
      if (!el) return;
      if (leaf >= 0) push(b.rig, b.model.mobile, leaf, TAP_PUSH, 0);
      kick();
      document.getElementById(el.slug)?.scrollIntoView({
        behavior: motionOn() ? "smooth" : "auto",
        block: "center",
      });
      return;
    }
    if (el) {
      sceneStore
        .getState()
        .navigate?.(`/projects/${encodeURIComponent(el.slug)}`);
    }
  }

  function frame(
    cam: PerspectiveCamera,
    width: number,
    height: number,
    delta: number
  ) {
    if (!attached) return;
    // Two shapes: the one the page shows at this breakpoint, as the CSS and
    // the labels do. One: the shape nearest this view's.
    // The slot's own box: the size the view hands down can lag a resize
    // (the view corrects the camera for its draw, but the labels are placed
    // with this camera first), so a measured slot wins.
    const box = pointer.host?.getBoundingClientRect();
    const w = box && box.height > 0 ? box.width : width;
    const h = box && box.height > 0 ? box.height : height;
    const view = w / Math.max(1, h);
    const two = board.aspects.length > 1;
    const aspect = two
      ? (board.aspects[wide ? 1 : 0] ?? FRAME_ASPECT)
      : nearestAspect(board.aspects, view, FRAME_ASPECT);
    const layout = two
      ? wide
        ? 1
        : 0
      : Math.max(0, board.aspects.indexOf(aspect));
    if (!built || built.key !== sourcesKey || built.layout !== layout) {
      build(sourcesKey, aspect, layout);
    }
    const b = built;
    if (!b) return;
    const dt = Math.min(Math.max(delta, 0), 1 / 20);
    const motion = motionOn();

    if (testedAt !== pointer.movedAt) {
      testedAt = pointer.movedAt;
      // Pressing, or just after a push, the pointer is pushing, not
      // choosing: a choice would turn the sheet square and calm the rest.
      hoverSheet =
        pointer.down || performance.now() - pushedAt < PUSH_QUIET
          ? -1
          : sheetUnderPointer(b, false);
    }
    // A sheet can be taken hold of: an open hand over one, a closed one
    // while it is held. Read every frame, so a release shows at once.
    const hand =
      pointer.down && pointer.presses === seenPress && pressedLeaf >= 0
        ? "grabbing"
        : hoverSheet >= 0
          ? "grab"
          : "";
    if (pointer.host && hand !== cursor) {
      cursor = hand;
      pointer.host.style.cursor = hand;
    }
    if (pointer.clicked) {
      pointer.clicked = false;
      // A tap has no hover before it: test where it landed.
      choose(b, sheetUnderPointer(b, true));
    }

    const pick =
      hoveredItem >= 0 && hoveredItem < b.model.elements.length
        ? hoveredItem
        : hoverSheet >= 0
          ? hoverSheet
          : pinned >= 0 && pinned < b.model.elements.length
            ? pinned
            : board.facing;
    if (pick !== selected) {
      selected = pick;
      b.rig.facing = pick >= 0 ? (b.model.mobile.leafOf[pick] ?? -1) : -1;
    }
    // The store can be cleared under us (a route change); keep it in step.
    const want = pick >= 0 ? (b.items[pick] ?? null) : null;
    if (sceneStore.getState().active !== want) {
      sceneStore.setState({ active: want });
    }

    // Chosen on the index or the home page (not a sheet hung alone): the
    // others fade a little toward the wall, so the choice reads at once.
    const chosen =
      board.alone === null &&
      selected >= 0 &&
      (hoveredItem >= 0 || hoverSheet >= 0 || pinned >= 0);
    dimTarget = chosen ? DIM : 0;
    const focusNow = chosen ? selected : -1;
    if (focusNow !== focusOf) {
      focusOf = focusNow;
      for (const el of b.model.elements) {
        const first = b.firstVertex[el.index] ?? 0;
        const on = focusNow < 0 || el.index === focusNow ? 1 : 0;
        b.focus.fill(on, first, first + OUTLINE_POINTS);
      }
      b.sheets.getAttribute("focus").needsUpdate = true;
    }

    let moving = false;
    if (motion) {
      stir(b);
      moving = advance(b.rig, b.model.mobile, dt);
      // The camera: a little parallax under a fine pointer, eased.
      const wantYaw = pointer.inside ? (pointer.u - 0.5) * 2 * LOOK_YAW : 0;
      const wantPitch = pointer.inside ? (pointer.v - 0.5) * 2 * LOOK_PITCH : 0;
      const k = LOOK_RATE * LOOK_RATE;
      const c = 2 * LOOK_RATE;
      look.yawV += (-k * (look.yaw - wantYaw) - c * look.yawV) * dt;
      look.pitchV += (-k * (look.pitch - wantPitch) - c * look.pitchV) * dt;
      look.yaw += look.yawV * dt;
      look.pitch += look.pitchV * dt;
      const off =
        Math.abs(look.yaw - wantYaw) +
        Math.abs(look.pitch - wantPitch) +
        Math.abs(look.yawV) +
        Math.abs(look.pitchV);
      if (off < 2e-4) {
        look.yaw = wantYaw;
        look.pitch = wantPitch;
        look.yawV = 0;
        look.pitchV = 0;
      } else {
        moving = true;
      }
      const dimOff = dimTarget - dim.value;
      if (Math.abs(dimOff) < 4e-3) {
        dim.value = dimTarget;
      } else {
        dim.value += dimOff * Math.min(1, dt * 9);
        moving = true;
      }
    } else {
      snap(b.rig, b.model.mobile);
      look.yaw = 0;
      look.pitch = 0;
      look.yawV = 0;
      look.pitchV = 0;
      dim.value = dimTarget;
    }
    pose(b.rig, b.model.mobile);

    b.view.aspect = view;
    cam.fov = b.view.fov;
    cam.aspect = view;
    cam.near = 0.1;
    cam.far = b.view.distance - b.view.wall + 10;
    // The camera orbits the mobile's middle; at rest it looks straight on.
    const reach = b.view.distance;
    const cp = Math.cos(look.pitch);
    cam.position.set(
      b.view.cx + reach * Math.sin(look.yaw) * cp,
      b.view.cy + reach * Math.sin(look.pitch),
      reach * Math.cos(look.yaw) * cp
    );
    cam.lookAt(b.view.cx, b.view.cy, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    camera = cam;

    writeSheets(b);
    // World units per CSS pixel, per unit of distance from the camera.
    const perPx = (2 * b.view.tan) / Math.max(1, h);
    writeRods(b, perPx, cam.position.x, cam.position.y, cam.position.z);
    moveTags(b);
    // While it moves, the labels' leaders fade (their sheets are elsewhere).
    const host = pointer.host?.closest<HTMLElement>(".eq-frame") ?? null;
    // Which of the frame's layouts hangs now, for the page and its tests.
    if (host !== hungHost || b.layout !== hungLayout) {
      hungHost?.removeAttribute("data-eq-hung");
      hungHost = host;
      hungLayout = b.layout;
      host?.setAttribute("data-eq-hung", String(b.layout));
    }
    if (host !== markedHost || moving !== markedMoving) {
      markedHost?.removeAttribute("data-eq-moving");
      markedHost = host;
      markedMoving = moving;
      if (moving) host?.setAttribute("data-eq-moving", "");
    }
    settle(moving);
  }

  return {
    root,
    attach,
    detach,
    frame,
    /** For tests: the live state, read only. */
    inspect: () => ({
      built: built !== null,
      attached,
      children: root.children.length,
    }),
    dispose: detach,
  };
}

export type MobileWorld = ReturnType<typeof createMobileWorld>;

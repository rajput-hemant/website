import {
  bendEnergy,
  bendGain,
  bendMoved,
  setBending,
} from "@/flavors/fiducial/lib/chamber/bend";
import {
  chamberEvents,
  type ChamberEvent,
} from "@/flavors/fiducial/lib/chamber/events";
import { decodeBoard } from "@/flavors/fiducial/lib/chamber/model";
import {
  onReconLive,
  reconLive,
} from "@/flavors/fiducial/lib/chamber/recon-live";
import {
  farthestPoint,
  RECON_DISTANCE,
  spreadTips,
} from "@/flavors/fiducial/lib/chamber/recon-view";
import {
  reconstruct,
  restep,
  type Reconstruction,
} from "@/flavors/fiducial/lib/chamber/reconstruction";
import { restField } from "@/flavors/fiducial/lib/chamber/tracks";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  type PerspectiveCamera,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { probe, setProbeWanted } from "./pointer";

/** The glasses either side of the liquid, chamber units. */
const GLASS_Z = 0.62;
/** How fast the orbit follows the reader, per second. */
const FOLLOW = 7;
/** Most tracks an event has, plus the beam: the size of the lit table. */
const MAX_LIT = 12;
/** Labels nearer than this on screen are pushed apart, CSS px. */
const TIP_GAP_PX = 32;
/**
 * The travel a resting finger stands for, plate widths a second: it holds
 * the bend at about half its strength (`BEND` in lib/chamber/bend.ts), as a
 * mouse passing at an easy pace does, for as long as the finger stays.
 */
const HELD_TRAVEL = 0.18;

const BACKDROP_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.999, 1.0);
}
`;

/* The lit liquid behind the event; it never turns with it. */
const BACKDROP_FRAGMENT = /* glsl */ `
uniform vec3 uLit;
uniform vec3 uLiquid;
uniform vec3 uEdge;
varying vec2 vUv;
void main() {
  vec2 d = (vUv - vec2(0.46, 0.56)) * vec2(1.25, 1.0);
  float r = length(d) * 1.45;
  vec3 color = mix(uLit, uLiquid, smoothstep(0.0, 0.72, r));
  color = mix(color, uEdge, smoothstep(0.72, 1.1, r));
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

const RIBBON_VERTEX = /* glsl */ `
uniform vec2 uResolution;
uniform float uDpr;
uniform float uFlat;
uniform float uLit[${MAX_LIT}];
attribute vec3 aPrev;
attribute vec3 aNext;
attribute float aSide;
attribute float aArc;
attribute float aTrack;
varying float vAcross;
varying float vHalf;
varying float vArc;
varying float vLit;
varying float vDepth;

vec3 flatten(vec3 p) {
  return uFlat > 0.5 ? vec3(p.xy, ${(-GLASS_Z).toFixed(2)}) : p;
}

void main() {
  mat4 mvp = projectionMatrix * modelViewMatrix;
  vec4 c = mvp * vec4(flatten(position), 1.0);
  vec4 cp = mvp * vec4(flatten(aPrev), 1.0);
  vec4 cn = mvp * vec4(flatten(aNext), 1.0);
  vec2 half_res = uResolution * 0.5;
  vec2 dir = cn.xy / cn.w * half_res - cp.xy / cp.w * half_res;
  dir = length(dir) < 1e-5 ? vec2(1.0, 0.0) : normalize(dir);
  vec2 normal = vec2(-dir.y, dir.x);
  int t = int(aTrack + 0.5);
  float lit = 0.0;
  for (int i = 0; i < ${MAX_LIT}; i++) {
    if (i == t) lit = uLit[i];
  }
  float width = (aTrack > ${MAX_LIT - 0.5} ? 0.8 : 1.35) + lit * 0.9;
  vHalf = width * uDpr;
  float reach = vHalf + uDpr;
  vAcross = aSide * reach;
  c.xy += normal * aSide * reach / half_res * c.w;
  vArc = aArc;
  vLit = lit;
  vDepth = clamp(position.z / ${GLASS_Z.toFixed(2)} * 0.5 + 0.5, 0.0, 1.0);
  gl_Position = c;
}
`;

const RIBBON_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uFlat;
uniform float uPxUnit;
uniform float uDpr;
varying float vAcross;
varying float vHalf;
varying float vArc;
varying float vLit;
varying float vDepth;

void main() {
  float across = abs(vAcross);
  float alpha;
  if (uFlat > 0.5) {
    // The shadow on the back glass: a faint, solid trace.
    alpha = (1.0 - smoothstep(vHalf * 0.4, vHalf * 0.4 + uDpr, across)) * 0.16;
  } else {
    // A chain of bubbles along the path.
    float spacing = 3.2 * uDpr;
    float t = vArc * uPxUnit / spacing;
    float along = (fract(t) - 0.5) * spacing;
    float d = length(vec2(along, across));
    float bead = 1.0 - smoothstep(vHalf - uDpr * 0.6, vHalf + uDpr * 0.6, d);
    float core = 0.35 * (1.0 - smoothstep(vHalf * 0.4, vHalf * 0.4 + uDpr, across));
    alpha = max(bead, core) * mix(0.62, 1.0, vDepth);
  }
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(mix(uInk, uAccent, vLit), alpha);
  #include <colorspace_fragment>
}
`;

type Built = {
  board: string;
  event: ChamberEvent;
  recon: Reconstruction;
  /** The shadows on the back glass and the tracks: one geometry, swapped on a bend. */
  meshes: Mesh[];
  /** Track index of each label's track, and the labels' elements. */
  labels: { el: HTMLElement; track: number }[];
  /** Each label's anchor (the track's furthest point) and its vertex, chamber units. */
  ends: Float32Array;
  tips: Float32Array;
  geometry: BufferGeometry;
  glass: BufferGeometry;
};

type RibbonLines = {
  tracks: readonly (readonly number[])[];
  beam: readonly number[];
  marks: readonly (readonly number[])[];
};

/** One ribbon per track: the event's tracks, then the beam, then the delta rays. */
function ribbonGeometry(r: RibbonLines): BufferGeometry {
  const lines: { points: readonly number[]; track: number }[] = [
    ...r.tracks.map((points, i) => ({ points, track: i })),
    { points: r.beam, track: r.tracks.length },
    ...r.marks.map((points) => ({ points, track: MAX_LIT })),
  ];
  const pos: number[] = [];
  const prev: number[] = [];
  const next: number[] = [];
  const side: number[] = [];
  const arc: number[] = [];
  const track: number[] = [];
  const index: number[] = [];
  let base = 0;
  for (const line of lines) {
    const n = Math.floor(line.points.length / 3);
    if (n < 2) continue;
    let along = 0;
    for (let i = 0; i < n; i++) {
      const p = i * 3;
      const a = Math.max(0, i - 1) * 3;
      const b = Math.min(n - 1, i + 1) * 3;
      const x = line.points[p] ?? 0;
      const y = line.points[p + 1] ?? 0;
      const z = line.points[p + 2] ?? 0;
      if (i > 0)
        along += Math.hypot(
          x - (line.points[a] ?? 0),
          y - (line.points[a + 1] ?? 0),
          z - (line.points[a + 2] ?? 0)
        );
      for (const s of [-1, 1]) {
        pos.push(x, y, z);
        prev.push(
          line.points[a] ?? 0,
          line.points[a + 1] ?? 0,
          line.points[a + 2] ?? 0
        );
        next.push(
          line.points[b] ?? 0,
          line.points[b + 1] ?? 0,
          line.points[b + 2] ?? 0
        );
        side.push(s);
        arc.push(along);
        track.push(line.track);
      }
      if (i < n - 1) {
        const v = base + i * 2;
        index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
    }
    base += n * 2;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("aPrev", new Float32BufferAttribute(prev, 3));
  g.setAttribute("aNext", new Float32BufferAttribute(next, 3));
  g.setAttribute("aSide", new Float32BufferAttribute(side, 1));
  g.setAttribute("aArc", new Float32BufferAttribute(arc, 1));
  g.setAttribute("aTrack", new Float32BufferAttribute(track, 1));
  g.setIndex(index);
  return g;
}

/**
 * The chamber's slab round the event: the back and front glass outlined,
 * joined at the corners, and the fiducial crosses etched on both. Turning
 * the event, the two sets of crosses part: that is how depth was measured.
 */
function glassGeometry(r: Reconstruction): BufferGeometry {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const t of r.tracks) {
    for (let i = 0; i + 2 < t.points.length; i += 3) {
      x0 = Math.min(x0, t.points[i] ?? 0);
      x1 = Math.max(x1, t.points[i] ?? 0);
      y0 = Math.min(y0, t.points[i + 1] ?? 0);
      y1 = Math.max(y1, t.points[i + 1] ?? 0);
    }
  }
  if (!Number.isFinite(x0)) {
    x0 = -1;
    x1 = 1;
    y0 = -1;
    y1 = 1;
  }
  const pad = 0.35;
  x0 -= pad + 0.6;
  x1 += pad;
  y0 -= pad;
  y1 += pad;
  const v: number[] = [];
  const seg = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number
  ) => v.push(ax, ay, az, bx, by, bz);
  for (const z of [-GLASS_Z, GLASS_Z]) {
    seg(x0, y0, z, x1, y0, z);
    seg(x1, y0, z, x1, y1, z);
    seg(x1, y1, z, x0, y1, z);
    seg(x0, y1, z, x0, y0, z);
    const c = 0.09;
    const xm = (x0 + x1) / 2;
    for (const [cx, cy] of [
      [x0 + 0.3, y0 + 0.3],
      [x1 - 0.3, y0 + 0.3],
      [x0 + 0.3, y1 - 0.3],
      [x1 - 0.3, y1 - 0.3],
      [xm, y1 - 0.3],
      [xm, y0 + 0.3],
    ]) {
      const px = cx ?? 0;
      const py = cy ?? 0;
      seg(px - c, py, z, px + c, py, z);
      seg(px, py - c, z, px, py + c, z);
    }
  }
  for (const [cx, cy] of [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ])
    seg(cx ?? 0, cy ?? 0, -GLASS_Z, cx ?? 0, cy ?? 0, GLASS_Z);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(v, 3));
  return g;
}

/**
 * The project page's event in three dimensions: the tracks as ribbons of
 * bubbles where they really run in the chamber, their shadows on the back
 * glass, the slab of the chamber with its crosses, all turned about the
 * middle of the picture as the reader orbits (the camera control, a drag
 * across the picture, or the pointer over it). At rest it matches the
 * poster: the same projection from the same camera. Draws only on a change.
 */
export function createReconWorld() {
  const root = new Group();
  const pivot = new Group();
  const inner = new Group();
  pivot.add(inner);
  const lit = new Float32Array(MAX_LIT);
  const backdropUniforms = {
    uLit: { value: new Color("#f2f3ee") },
    uLiquid: { value: new Color("#dfe1d9") },
    uEdge: { value: new Color("#c9cbc2") },
  };
  const ribbonUniforms = {
    uResolution: { value: new Vector2(1, 1) },
    uDpr: { value: 1 },
    uPxUnit: { value: 100 },
    uFlat: { value: 0 },
    uLit: { value: lit },
    uInk: { value: new Color("#161615") },
    uAccent: { value: new Color("#b02c1a") },
  };
  const shadowUniforms = { ...ribbonUniforms, uFlat: { value: 1 } };
  const backdropMaterial = new ShaderMaterial({
    uniforms: backdropUniforms,
    vertexShader: BACKDROP_VERTEX,
    fragmentShader: BACKDROP_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  const ribbonMaterial = new ShaderMaterial({
    uniforms: ribbonUniforms,
    vertexShader: RIBBON_VERTEX,
    fragmentShader: RIBBON_FRAGMENT,
    side: DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const shadowMaterial = new ShaderMaterial({
    uniforms: shadowUniforms,
    vertexShader: RIBBON_VERTEX,
    fragmentShader: RIBBON_FRAGMENT,
    side: DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const glassMaterial = new LineBasicMaterial({
    color: new Color("#161615"),
    transparent: true,
    opacity: 0.3,
    depthTest: false,
    depthWrite: false,
  });
  const backdropPlane = new PlaneGeometry(1, 1);
  const backdrop = new Mesh(backdropPlane, backdropMaterial);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = 0;
  root.add(backdrop, pivot);

  let built: Built | null = null;
  let attached = false;
  let boardKey = "";
  let litKey = "";
  let readoutOf: Record<string, string> = {};
  let offStore = () => {};
  let offTheme = () => {};
  let offLive = () => {};
  const angle = { yaw: 0, pitch: 0 };
  // The field the reader's pointer bends, as on the plate: travel across
  // the picture pumps it and it fades on its own; the tracks are stepped
  // again only when the bend has moved enough to show.
  const field = restField();
  let energy = 0;
  const bent = { gain: 0, x: 0, y: 0 };
  const tmp = new Vector3();
  const tmp2 = new Vector3();

  function colors() {
    backdropUniforms.uLit.value.setStyle(
      tokenColor("--color-liquid-lit", "#f2f3ee")
    );
    backdropUniforms.uLiquid.value.setStyle(
      tokenColor("--color-liquid", "#dfe1d9")
    );
    backdropUniforms.uEdge.value.setStyle(
      tokenColor("--color-liquid-edge", "#c9cbc2")
    );
    const ink = tokenColor("--color-track", "#161615");
    ribbonUniforms.uInk.value.setStyle(ink);
    glassMaterial.color.setStyle(ink);
    ribbonUniforms.uAccent.value.setStyle(
      tokenColor("--color-accent", "#b02c1a")
    );
    kick();
  }

  function free() {
    if (!built) return;
    inner.clear();
    built.geometry.dispose();
    built.glass.dispose();
    built = null;
  }

  function slot(): HTMLElement | null {
    return document.querySelector<HTMLElement>("[data-fd-recon-slot]");
  }

  function build() {
    free();
    const board = decodeBoard(boardKey);
    const event = chamberEvents(board.sources)[board.focus];
    if (!event) return;
    const recon = reconstruct(event);
    const host = slot();
    try {
      const parsed: unknown = JSON.parse(host?.dataset.fdReconSlot ?? "{}");
      readoutOf = {};
      if (typeof parsed === "object" && parsed !== null)
        for (const [k, v] of Object.entries(parsed))
          if (typeof v === "string") readoutOf[k] = v;
    } catch {
      readoutOf = {};
    }
    const geometry = ribbonGeometry({
      tracks: recon.tracks.map((t) => t.points),
      beam: recon.beam,
      marks: recon.marks,
    });
    const glass = glassGeometry(recon);
    const shadows = new Mesh(geometry, shadowMaterial);
    shadows.frustumCulled = false;
    shadows.renderOrder = 1;
    const box = new LineSegments(glass, glassMaterial);
    box.frustumCulled = false;
    box.renderOrder = 2;
    const tracks = new Mesh(geometry, ribbonMaterial);
    tracks.frustumCulled = false;
    tracks.renderOrder = 3;
    inner.add(shadows, box, tracks);

    // Turns about the middle of the picture, on the plane of the vertex.
    const { fit, width, height } = recon;
    const px = (width / 2 - fit.ox) / fit.scale;
    const py = (fit.oy - height / 2) / fit.scale;
    pivot.position.set(px, py, 0);
    inner.position.set(-px, -py, 0);

    const labels: Built["labels"] = [];
    for (const el of host?.querySelectorAll<HTMLElement>("[data-recon-tip]") ??
      []) {
      const track = recon.tracks.findIndex((t) => t.id === el.dataset.reconTip);
      if (track >= 0) labels.push({ el, track });
    }
    const ends = new Float32Array(labels.length * 6);
    labels.forEach((l, i) => {
      const pts = recon.tracks[l.track]?.points ?? [];
      // The furthest point, pushed out away from the vertex.
      const j = farthestPoint(pts) * 3;
      const k = 0;
      for (let a = 0; a < 3; a++) {
        ends[i * 6 + a] = pts[j + a] ?? 0;
        ends[i * 6 + 3 + a] = pts[k + a] ?? 0;
      }
    });
    built = {
      board: boardKey,
      event,
      recon,
      meshes: [shadows, tracks],
      labels,
      ends,
      tips: new Float32Array(labels.length * 2),
      geometry,
      glass,
    };
    litKey = "";
  }

  function readLit() {
    if (!built || litKey === reconLive.lit) return;
    litKey = reconLive.lit;
    lit.fill(0);
    built.recon.tracks.forEach((t, i) => {
      if (i < MAX_LIT && readoutOf[t.label] === litKey) lit[i] = 1;
    });
    const beam = built.recon.tracks.length;
    if (beam < MAX_LIT && readoutOf.beam === litKey) lit[beam] = 1;
    for (const l of built.labels) {
      const label = built.recon.tracks[l.track]?.label ?? "";
      l.el.toggleAttribute("data-on", readoutOf[label] === litKey);
    }
  }

  /** The tracks stepped again in the bent field (or exactly at rest). */
  function bend(b: Built) {
    const lines =
      field.gain === 0
        ? {
            tracks: b.recon.tracks.map((t) => t.points),
            beam: b.recon.beam,
            marks: b.recon.marks,
          }
        : restep(b.event, field);
    const geometry = ribbonGeometry(lines);
    // The labels follow their tracks' furthest points.
    b.labels.forEach((l, i) => {
      const pts = lines.tracks[l.track] ?? [];
      const j = farthestPoint(pts) * 3;
      for (let a = 0; a < 3; a++) b.ends[i * 6 + a] = pts[j + a] ?? 0;
    });
    b.geometry.dispose();
    b.geometry = geometry;
    for (const mesh of b.meshes) mesh.geometry = geometry;
  }

  function attach() {
    if (attached) return;
    attached = true;
    setProbeWanted(true);
    offStore = sceneStore.subscribe((s, prev) => {
      if (s.board !== prev.board) kick();
    });
    offLive = onReconLive(() => kick());
    offTheme = watchTheme(colors);
    colors();
  }

  function detach() {
    if (!attached) return;
    attached = false;
    setProbeWanted(false);
    setBending(false);
    energy = 0;
    field.gain = 0;
    bent.gain = 0;
    offStore();
    offTheme();
    offLive();
    offStore = () => {};
    offTheme = () => {};
    offLive = () => {};
    free();
    backdropPlane.dispose();
    backdropMaterial.dispose();
    ribbonMaterial.dispose();
    shadowMaterial.dispose();
    glassMaterial.dispose();
    boardKey = "";
    litKey = "";
    angle.yaw = 0;
    angle.pitch = 0;
    settle(false);
  }

  function placeCamera(camera: PerspectiveCamera, r: Reconstruction) {
    const n = 0.1;
    const far = 40;
    const k = n / RECON_DISTANCE;
    const { fit, width, height } = r;
    camera.position.set(0, 0, RECON_DISTANCE);
    camera.rotation.set(0, 0, 0);
    camera.near = n;
    camera.far = far;
    // Off axis, so at rest the z = 0 plane lies where the poster draws it.
    camera.projectionMatrix.makePerspective(
      (-fit.ox / fit.scale) * k,
      ((width - fit.ox) / fit.scale) * k,
      (fit.oy / fit.scale) * k,
      ((fit.oy - height) / fit.scale) * k,
      n,
      far
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }

  /** The labels, at each track's end on screen, pushed clear of each other. */
  function placeLabels(
    camera: PerspectiveCamera,
    b: Built,
    width: number,
    height: number
  ) {
    const { ends, tips, labels } = b;
    for (let i = 0; i < labels.length; i++) {
      tmp
        .set(ends[i * 6] ?? 0, ends[i * 6 + 1] ?? 0, ends[i * 6 + 2] ?? 0)
        .applyMatrix4(inner.matrixWorld)
        .project(camera);
      tmp2
        .set(ends[i * 6 + 3] ?? 0, ends[i * 6 + 4] ?? 0, ends[i * 6 + 5] ?? 0)
        .applyMatrix4(inner.matrixWorld)
        .project(camera);
      const x = (tmp.x * 0.5 + 0.5) * width;
      const y = (-tmp.y * 0.5 + 0.5) * height;
      const dx = x - (tmp2.x * 0.5 + 0.5) * width;
      const dy = y - (-tmp2.y * 0.5 + 0.5) * height;
      const d = Math.hypot(dx, dy) || 1;
      tips[i * 2] = x + (dx / d) * 16;
      tips[i * 2 + 1] = y + (dy / d) * 16;
    }
    spreadTips(tips, TIP_GAP_PX, width, height, 8);
    for (let i = 0; i < labels.length; i++) {
      const l = labels[i];
      if (!l) continue;
      l.el.style.transform = `translate(${tips[i * 2] ?? 0}px, ${tips[i * 2 + 1] ?? 0}px)`;
    }
  }

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dt: number,
    dpr = 1
  ) {
    if (!attached || !width || !height) return;
    const next = sceneStore.getState().board ?? "";
    if (!built || built.board !== next) {
      boardKey = next;
      build();
    }
    const b = built;
    if (!b) return;
    readLit();
    placeCamera(camera, b.recon);

    const t = Math.min(dt, 1 / 20);
    const follow = motionOn() ? 1 - Math.exp(-t * FOLLOW) : 1;
    angle.yaw += (reconLive.yaw - angle.yaw) * follow;
    angle.pitch += (reconLive.pitch - angle.pitch) * follow;
    const moving =
      Math.abs(reconLive.yaw - angle.yaw) > 1e-4 ||
      Math.abs(reconLive.pitch - angle.pitch) > 1e-4;
    if (!moving) {
      angle.yaw = reconLive.yaw;
      angle.pitch = reconLive.pitch;
    }
    pivot.rotation.set(angle.pitch, angle.yaw, 0, "YXZ");
    root.updateMatrixWorld();

    ribbonUniforms.uResolution.value.set(width * dpr, height * dpr);
    ribbonUniforms.uDpr.value = dpr;
    ribbonUniforms.uPxUnit.value =
      b.recon.fit.scale * (width / b.recon.width) * dpr;

    // Travel across the picture pumps the bend under the pointer; with
    // motion off the field holds still.
    // A resting finger pumps it as a steady pass would, where it rests.
    const travel = probe.travel + (probe.held ? HELD_TRAVEL * t : 0);
    energy = bendEnergy(energy, motionOn() ? travel : 0, t);
    probe.travel = 0;
    if (probe.inside) {
      // The pointer on the vertex's plane, as the poster's projection puts it.
      const { fit } = b.recon;
      field.px = (probe.u * b.recon.width - fit.ox) / fit.scale;
      field.py = (fit.oy - probe.v * b.recon.height) / fit.scale;
    }
    field.gain = bendGain(energy, probe.pressed);
    if (bendMoved(field.gain, field.px, field.py, bent)) {
      bent.gain = field.gain;
      bent.x = field.px;
      bent.y = field.py;
      bend(b);
    }
    setBending(energy > 0);

    placeLabels(camera, b, width, height);
    settle(moving || energy > 0);
  }

  return {
    root,
    attach,
    detach,
    frame,
    inspect: () => ({
      built: built !== null,
      attached,
      yaw: angle.yaw,
      pitch: angle.pitch,
      tracks: built?.recon.tracks.length ?? 0,
      lit: litKey,
      energy,
      gain: field.gain,
    }),
    dispose: detach,
  };
}

export type ReconWorld = ReturnType<typeof createReconWorld>;

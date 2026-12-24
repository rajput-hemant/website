import * as React from "react";
import {
  COLS,
  marqueeSteps,
  renderDisplay,
  ROWS,
  type DisplayInput,
} from "@/flavors/device/lib/display";
import { levelsFor } from "@/flavors/device/lib/product";
import { detent, dialAngle } from "@/flavors/device/lib/scene/drawing";
import {
  ANCHORS,
  DIAL,
  DOTS,
  FADERS,
  faderX,
  FOOT,
  GRILLE_HOLES,
  GRILLE_R,
  LAYERS,
  LIFT,
  PARTS,
  RATING,
  SHADOW,
  SHELL,
  TOP,
  type AnchorId,
  type ControlId,
  type Finish,
  type Layer,
  type Part,
} from "@/flavors/device/lib/scene/model";
import {
  ELEVATION_RANGE,
  orbit,
  resetOrbit,
} from "@/flavors/device/lib/scene/orbit";
import { poseFor, views, type Pose } from "@/flavors/device/lib/scene/poses";
import { unitSound } from "@/flavors/device/lib/sound/voices";
import { stageStore } from "@/flavors/device/lib/stage-store";
import { unitStore } from "@/flavors/device/lib/unit-store";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Shape,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  type Intersection,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { useSceneSlot } from "@/lib/scene/session";
import { input, sceneStore } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

/** What a pointer can land on: a control, or the display (which opens the program). */
export type Target = ControlId | "display";

/**
 * The scene's picker, set by the live world: what sits under a point in
 * the slot (normalised device coordinates). The input binding reads it, so
 * the DOM listeners never import three.js themselves.
 */
export const picker: {
  pick: (x: number, y: number) => Target | null;
  /**
   * The same, against the page's resting pose with no hand's turn on it:
   * where a key will be once the unit is home.
   */
  pickHome: (x: number, y: number) => Target | null;
} = {
  pick: () => null,
  pickHome: () => null,
};

/** Moves `state.value` towards `target`; whether it is still moving. */
function approach(
  state: { value: number },
  target: number,
  rate: number,
  dt: number,
  epsilon = 1e-4
) {
  const d = target - state.value;
  if (Math.abs(d) < epsilon) {
    state.value = target;
    return false;
  }
  state.value += d * (1 - Math.pow(1 - rate, dt * 60));
  return true;
}

/** A rounded rectangle in plan, extruded up from y 0 to `h`, softly bevelled. */
function roundedBox(w: number, d: number, h: number, r: number) {
  const bevel = h > 0.03 ? Math.min(0.014, h / 4, r / 2) : 0;
  const hw = w / 2 - bevel;
  const hd = d / 2 - bevel;
  const rr = Math.max(0.001, Math.min(r - bevel, hw, hd));
  const shape = new Shape();
  shape.moveTo(-hw + rr, -hd);
  shape.lineTo(hw - rr, -hd);
  shape.absarc(hw - rr, -hd + rr, rr, -Math.PI / 2, 0, false);
  shape.lineTo(hw, hd - rr);
  shape.absarc(hw - rr, hd - rr, rr, 0, Math.PI / 2, false);
  shape.lineTo(-hw + rr, hd);
  shape.absarc(-hw + rr, hd - rr, rr, Math.PI / 2, Math.PI, false);
  shape.lineTo(-hw, -hd + rr);
  shape.absarc(-hw + rr, -hd + rr, rr, Math.PI, (Math.PI * 3) / 2, false);
  const geometry = new ExtrudeGeometry(shape, {
    depth: h - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  // Extruded along +z from the shape in xy: stand it up so it rises in y.
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  return geometry;
}

/** The contact shadow under the unit: a soft radial falloff, no text. */
function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,0.5)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.2)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const FINISH_TOKENS: Record<Finish, [string, string]> = {
  shell: ["--color-scene-shell", "#e6e4de"],
  plate: ["--color-scene-plate", "#f3f2ee"],
  key: ["--color-scene-key", "#d9d7d0"],
  knob: ["--color-scene-knob", "#c9c7c0"],
  cap: ["--color-scene-cap", "#2a2a2b"],
  fader: ["--color-scene-fader", "#2a2a2b"],
  slot: ["--color-scene-slot", "#bcbab3"],
  glass: ["--color-glass", "#161718"],
  signal: ["--color-signal", "#ff4f00"],
  board: ["--color-scene-board", "#2f3b35"],
  chip: ["--color-scene-chip", "#1c1d1e"],
  cell: ["--color-scene-cell", "#b9bcc0"],
  port: ["--color-scene-cap", "#2a2a2b"],
};

const ROUGHNESS: Record<Finish, number> = {
  shell: 0.62,
  plate: 0.55,
  key: 0.6,
  knob: 0.38,
  cap: 0.5,
  fader: 0.45,
  slot: 0.85,
  glass: 0.12,
  signal: 0.48,
  board: 0.7,
  chip: 0.4,
  cell: 0.3,
  port: 0.6,
};

/** How far a key travels when pressed, and lifts under a fine pointer. */
const TRAVEL = 0.028;
const HOVER_LIFT = 0.006;
/** Steps closer than this frame gap are continuous runs, worth sampling. */
const DRIVEN_DT = 1 / 40;
/** How long the name's run takes per column of the display, ms. */
const MARQUEE_MS = 22;
/** A motor test: the faders' time at the top stop, then at the bottom, ms. */
const SWEEP_MS = 520;
/**
 * Arriving on a page, the unit swings into its new pose from a little way
 * round and a little further off, so a change of page reads as the unit
 * being moved, not cut to its new place.
 */
const ARRIVE = { azimuth: 0.55, elevation: 0.12, distance: 1.22 };
const ROUTE_ORDER = ["home", "projects", "project", "about", "notfound"];

type ControlMesh = { object: Object3D; base: number; depth: { value: number } };

function createWorld(onDriven: (driven: boolean) => void) {
  const root = new Group();
  const hemi = new HemisphereLight(0xffffff, 0x888888, 1.35);
  const key = new DirectionalLight(0xffffff, 2.1);
  key.position.set(-3, 7, 5);
  const rim = new DirectionalLight(0xffffff, 2);
  rim.position.set(5, 3, -4);
  root.add(hemi, key, rim);

  const unit = new Group();
  root.add(unit);
  const layers: Record<Layer, Group> = {
    shell: new Group(),
    cell: new Group(),
    board: new Group(),
    plate: new Group(),
  };
  for (const layer of LAYERS) unit.add(layers[layer]);

  const geometries: BufferGeometry[] = [];
  const keep = <T extends BufferGeometry>(geometry: T) => {
    geometries.push(geometry);
    return geometry;
  };
  const materials: Material[] = [];
  const textures: Texture[] = [];
  const instanced: InstancedMesh[] = [];

  const finishes = new Map<Finish, MeshStandardMaterial>();
  const finishOf = (finish: Finish) => {
    const existing = finishes.get(finish);
    if (existing) return existing;
    const material = new MeshStandardMaterial({
      roughness: ROUGHNESS[finish],
      metalness: finish === "cell" ? 0.6 : finish === "knob" ? 0.15 : 0,
    });
    finishes.set(finish, material);
    materials.push(material);
    return material;
  };

  const geometryOf = (part: Part) =>
    keep(
      part.shape === "cylinder"
        ? new CylinderGeometry(part.r, part.r, part.h, 48).translate(
            0,
            part.h / 2,
            0
          )
        : roundedBox(part.w, part.d, part.h, part.r)
    );

  const controls = new Map<ControlId, ControlMesh>();
  const pickables: Object3D[] = [];
  const targets = new Map<Object3D, Target>();
  const inside: Object3D[] = [];
  let dial: Group | null = null;

  for (const part of PARTS) {
    const mesh = new Mesh(geometryOf(part), finishOf(part.finish));
    mesh.position.set(part.x, part.y, part.z);
    if (part.inside) {
      inside.push(mesh);
      mesh.visible = false;
    }
    if (part.control === "dial") {
      // The dial turns as a group: the knob, its index and its knurling.
      const group = new Group();
      group.position.set(part.x, part.y, part.z);
      mesh.position.set(0, 0, 0);
      group.add(mesh);
      dial = group;
      layers[part.layer].add(group);
      controls.set("dial", {
        object: group,
        base: part.y,
        depth: { value: 0 },
      });
    } else {
      layers[part.layer].add(mesh);
      if (part.control) {
        controls.set(part.control, {
          object: mesh,
          base: part.y,
          depth: { value: 0 },
        });
      }
    }
    if (part.control) {
      targets.set(mesh, part.control);
      pickables.push(mesh);
    }
    if (part.finish === "glass") {
      targets.set(mesh, "display");
      pickables.push(mesh);
    }
  }

  // The dial's index line and knurled ribs ride with it.
  const indexMat = finishOf("signal");
  if (dial) {
    const index = new Mesh(
      keep(new BoxGeometry(0.03, 0.008, DIAL.r * 0.55)),
      indexMat
    );
    index.position.set(0, DIAL.h + 0.004, -DIAL.r * 0.6);
    dial.add(index);
    const ribs = new InstancedMesh(
      keep(new BoxGeometry(0.012, DIAL.h * 0.8, 0.03)),
      finishOf("knob"),
      36
    );
    const m = new Matrix4();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      m.makeRotationY(-a);
      m.setPosition(
        Math.sin(a) * (DIAL.r + 0.004),
        DIAL.h * 0.45,
        Math.cos(a) * (DIAL.r + 0.004)
      );
      ribs.setMatrixAt(i, m);
    }
    dial.add(ribs);
    instanced.push(ribs);
  }

  // The fader caps travel along their slots.
  const faderGeo = keep(
    roundedBox(FADERS.cap.w, FADERS.cap.d, FADERS.cap.h, 0.018)
  );
  const faders = FADERS.z.map((z) => {
    const mesh = new Mesh(faderGeo, finishOf("fader"));
    mesh.position.set(faderX(0), TOP, z);
    layers.plate.add(mesh);
    return { mesh, x: { value: faderX(0) } };
  });

  // The display's dot matrix: one instanced draw.
  const dotMat = new MeshBasicMaterial({ toneMapped: false });
  materials.push(dotMat);
  const dots = new InstancedMesh(
    keep(new PlaneGeometry(DOTS.size, DOTS.size).rotateX(-Math.PI / 2)),
    dotMat,
    COLS * ROWS
  );
  {
    const m = new Matrix4();
    const off = new Color(0);
    for (let i = 0; i < COLS * ROWS; i++) {
      m.makeTranslation(
        DOTS.x0 + (i % COLS) * DOTS.pitch,
        TOP + 0.0035,
        DOTS.z0 + Math.floor(i / COLS) * DOTS.pitch
      );
      dots.setMatrixAt(i, m);
      dots.setColorAt(i, off);
    }
  }
  layers.plate.add(dots);
  instanced.push(dots);

  // The speaker grille: one instanced draw of dark holes.
  const holes = new InstancedMesh(
    keep(new CircleGeometry(GRILLE_R, 16).rotateX(-Math.PI / 2)),
    finishOf("cap"),
    GRILLE_HOLES.length
  );
  {
    const m = new Matrix4();
    GRILLE_HOLES.forEach((hole, i) => {
      m.makeTranslation(hole.x, TOP + 0.0015, hole.z);
      holes.setMatrixAt(i, m);
    });
  }
  layers.plate.add(holes);
  instanced.push(holes);

  // Underneath: four feet and the rating label, seen only from below.
  const footGeo = keep(
    new CylinderGeometry(FOOT.r, FOOT.r * 0.92, FOOT.h, 24).translate(
      0,
      -FOOT.h / 2,
      0
    )
  );
  const fx = SHELL.w / 2 - FOOT.inset;
  const fz = SHELL.d / 2 - FOOT.inset;
  for (const [x, z] of [
    [-fx, -fz],
    [fx, -fz],
    [-fx, fz],
    [fx, fz],
  ]) {
    const foot = new Mesh(footGeo, finishOf("cap"));
    foot.position.set(x ?? 0, 0, z ?? 0);
    layers.shell.add(foot);
  }
  const rating = new Mesh(
    keep(new PlaneGeometry(RATING.w, RATING.d).rotateX(Math.PI / 2)),
    finishOf("plate")
  );
  rating.position.set(RATING.x, -0.001, RATING.z);
  layers.shell.add(rating);
  const ratingMark = new Mesh(
    keep(new PlaneGeometry(0.18, 0.05).rotateX(Math.PI / 2)),
    indexMat
  );
  ratingMark.position.set(RATING.x - RATING.w / 2 + 0.17, -0.002, RATING.z);
  layers.shell.add(ratingMark);

  // The contact shadow on the floor.
  const shadowMap = shadowTexture();
  textures.push(shadowMap);
  const shadowMat = new MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  materials.push(shadowMat);
  const shadow = new Mesh(
    keep(new PlaneGeometry(SHADOW.w, SHADOW.d).rotateX(-Math.PI / 2)),
    shadowMat
  );
  shadow.position.y = -FOOT.h - 0.002;
  root.add(shadow);

  /* Colours from the CSS tokens, again on every theme flip. */
  const dotColours = [new Color(), new Color(), new Color(), new Color()];
  const colours = () => {
    for (const [finish, material] of finishes) {
      const [token, fallback] = FINISH_TOKENS[finish];
      material.color.set(tokenColor(token, fallback));
    }
    const signal = tokenColor("--color-signal", "#ff4f00");
    indexMat.emissive.set(signal);
    indexMat.emissiveIntensity = 0.35;
    hemi.color.set(tokenColor("--color-scene-sky", "#ffffff"));
    hemi.groundColor.set(tokenColor("--color-scene-floor", "#a8a59c"));
    rim.color.set(tokenColor("--color-scene-rim", "#b4b4b4"));
    // Ivory is pale ABS: under Graphite's even fill it washes flat. It takes
    // less fill and a stronger, warmer key from the upper left, so the
    // key chamfers, the knurl and the plate's edge catch light and the
    // sides fall into shade, as Graphite's do against its rim light.
    const shell = finishes.get("shell")?.color;
    const pale = shell ? shell.r + shell.g + shell.b > 1.8 : false;
    hemi.intensity = pale ? 0.6 : 1.35;
    key.intensity = pale ? 3.2 : 2.1;
    key.color.set(pale ? "#fffaf2" : "#ffffff");
    rim.intensity = pale ? 1.4 : 2;
    for (const [finish, material] of finishes) {
      const base = ROUGHNESS[finish];
      // Glossier keys and knob on Ivory, so the key light leaves a highlight.
      material.roughness =
        pale && (finish === "key" || finish === "knob" || finish === "plate")
          ? base * 0.72
          : base;
    }
    const glass = tokenColor("--color-glass", "#161718");
    dotColours[0]?.set(glass);
    dotColours[2]?.set(tokenColor("--color-dot", "#f2efe6"));
    // The unlit dots: the dot colour faintly over the glass, as in the poster.
    if (dotColours[0] && dotColours[2]) {
      dotColours[1]?.copy(dotColours[0]).lerp(dotColours[2], 0.09);
    }
    dotColours[3]?.set(signal);
    paintDisplay();
    kick();
  };

  /** The route's pose, unless the page has turned the unit to a view. */
  const currentPose = () => {
    const { view } = stageStore.getState();
    return view ? views[view] : poseFor(sceneStore.getState().route);
  };
  let pose: Pose = currentPose();
  let explodeTarget = stageStore.getState().explode ?? pose.explode;

  /* The name's run across the display: when it began, and the column shown. */
  const lit = new Uint8Array(COLS * ROWS);
  const show: DisplayInput = { index: null, count: 0, name: "" };
  const marquee = { start: -1, steps: 0, step: Infinity };
  const runName = () => {
    const { programs, selected } = unitStore.getState();
    const program = programs[selected];
    if (!program || !pose.signal || !motionOn()) {
      marquee.start = -1;
      marquee.step = Infinity;
      return;
    }
    marquee.start = performance.now();
    marquee.steps = marqueeSteps(program.name);
    marquee.step = 0;
  };
  /* The faders' motor test: when it began, or -1. */
  let sweepStart = -1;

  function paintDisplay() {
    const { programs, selected, armed } = unitStore.getState();
    const program = programs[selected];
    show.index = pose.signal && program ? selected : null;
    show.count = programs.length;
    show.name = program?.name ?? "";
    show.step = marquee.step;
    renderDisplay(show, lit);
    for (let i = 0; i < lit.length; i++) {
      // Woken by a first tap: every lit dot in signal, a second tap opens.
      const dot = lit[i] ?? 0;
      const colour = dotColours[armed && dot === 2 ? 3 : dot];
      if (colour) dots.setColorAt(i, colour);
    }
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  }

  /* Targets the frame loop eases towards. */
  const start = unitStore.getState();
  // The dial turns the other way from its drawn angle: three.js turns
  // counter-clockwise about y, the drawing measures clockwise from above.
  let dialTarget = -dialAngle(start.selected, start.programs.length);
  const dialTurn = { value: dialTarget };
  let levels = levelsFor(start.programs[start.selected], start.programs);
  const aim = (state: typeof start, prev: typeof start) => {
    const count = state.programs.length;
    if (state.programs !== prev.programs || count < 2) {
      dialTarget = -dialAngle(state.selected, count);
    } else {
      // The short way round, so a wrap from the last program turns one detent.
      let d = state.selected - prev.selected;
      if (Math.abs(d) > count / 2) d -= Math.sign(d) * count;
      dialTarget -= d * detent(count);
    }
    levels = levelsFor(state.programs[state.selected], state.programs);
  };
  // The first paint, before the effect wires the world up.
  colours();

  /* Picking: a reused ray, run on pointer events only, never per frame. */
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  let pickCamera: PerspectiveCamera | null = null;
  const hits: Intersection[] = [];
  const pick = (x: number, y: number): Target | null => {
    if (!pickCamera) return null;
    ndc.set(x, y);
    raycaster.setFromCamera(ndc, pickCamera);
    hits.length = 0;
    raycaster.intersectObjects(pickables, false, hits);
    const hit = hits[0];
    return hit ? (targets.get(hit.object) ?? null) : null;
  };

  /**
   * Wires the world to the page: the theme, both stores and the picker.
   * Returns its undo, so a remount (StrictMode, an Activity coming back)
   * wires it again instead of leaving a unit that no longer listens.
   */
  function attach() {
    // Whatever changed while detached: the route, the program, the finish.
    resetOrbit();
    pose = currentPose();
    explodeTarget = stageStore.getState().explode ?? pose.explode;
    const now = unitStore.getState();
    // The nearest turn to where the dial stands, so it never spins back.
    const angle = -dialAngle(now.selected, now.programs.length);
    const turns = Math.round((dialTurn.value - angle) / (Math.PI * 2));
    dialTarget = angle + turns * Math.PI * 2;
    levels = levelsFor(now.programs[now.selected], now.programs);
    colours();
    const offTheme = watchTheme(colours);
    const offUnit = unitStore.subscribe((state, prev) => {
      if (
        state.selected !== prev.selected ||
        state.programs !== prev.programs
      ) {
        aim(state, prev);
        runName();
        paintDisplay();
        if (state.steps !== prev.steps) unitSound("motor");
      }
      if (state.shows !== prev.shows) {
        runName();
        paintDisplay();
      } else if (state.armed !== prev.armed) paintDisplay();
      kick();
    });
    const offScene = sceneStore.subscribe((state, prev) => {
      if (state.route !== prev.route) {
        resetOrbit();
        pose = currentPose();
        explodeTarget = stageStore.getState().explode ?? pose.explode;
        arrive(prev.route, state.route);
        paintDisplay();
      }
      kick();
    });
    const offStage = stageStore.subscribe((state, prev) => {
      // A page turning the unit to a view takes it back from the hand.
      if (state.view !== prev.view) resetOrbit();
      if (state.sweeps !== prev.sweeps) {
        sweepStart = motionOn() ? performance.now() : -1;
        if (sweepStart >= 0) unitSound("motor");
      }
      pose = currentPose();
      explodeTarget = stageStore.getState().explode ?? pose.explode;
      kick();
    });
    picker.pick = pick;
    picker.pickHome = pickHome;
    return () => {
      offTheme();
      offUnit();
      offScene();
      offStage();
      if (picker.pick === pick) picker.pick = () => null;
      if (picker.pickHome === pickHome) picker.pickHome = () => null;
      pickCamera = null;
    };
  }

  /* Damped state. */
  const az = { value: pose.azimuth };
  const el = { value: pose.elevation };
  const dist = { value: pose.distance };
  const tx = { value: pose.target[0] };
  const ty = { value: pose.target[1] };
  const tz = { value: pose.target[2] };
  const explode = { value: pose.explode };
  const tiltX = { value: 0 };
  const tiltY = { value: 0 };
  // The hand's turn, on top of the pose: quick to follow, slower to glide.
  const turnAz = { value: 0 };
  const turnEl = { value: 0 };
  const eye = new Vector3();
  const look = new Vector3();
  const point = new Vector3();

  /**
   * Into a new page's pose from a little way round (the way the reader
   * went through the site) and a little further off: the damped camera
   * then carries the unit into place. Reduced motion lands at once.
   */
  function arrive(from: string, to: string) {
    // Not on the first load: the first frame lines up with the poster.
    if (!framed || !motionOn()) return;
    const a = ROUTE_ORDER.indexOf(from);
    const b = ROUTE_ORDER.indexOf(to);
    const dir = a < 0 || b < 0 || b >= a ? 1 : -1;
    az.value = pose.azimuth + dir * ARRIVE.azimuth;
    el.value = pose.elevation + ARRIVE.elevation;
    dist.value = pose.distance * ARRIVE.distance;
  }

  /* The camera at the page's resting pose, with no hand's turn: a tap aimed where a key rests. */
  const homeCamera = new PerspectiveCamera();
  let homeAspect = 1;
  const pickHome = (x: number, y: number): Target | null => {
    if (!pickCamera) return null;
    const fit = Math.max(1, pose.aspect / homeAspect);
    const c = Math.cos(pose.elevation);
    const [px, py, pz] = pose.target;
    look.set(px, py, pz);
    eye.set(
      px + pose.distance * Math.sin(pose.azimuth) * c * fit,
      py + pose.distance * Math.sin(pose.elevation) * fit,
      pz + pose.distance * Math.cos(pose.azimuth) * c * fit
    );
    homeCamera.fov = pose.fov;
    homeCamera.aspect = homeAspect;
    homeCamera.near = pickCamera.near;
    homeCamera.far = pickCamera.far;
    homeCamera.position.copy(eye);
    homeCamera.lookAt(look);
    homeCamera.updateProjectionMatrix();
    homeCamera.updateMatrixWorld();
    ndc.set(x, y);
    raycaster.setFromCamera(ndc, homeCamera);
    hits.length = 0;
    raycaster.intersectObjects(pickables, false, hits);
    const hit = hits[0];
    return hit ? (targets.get(hit.object) ?? null) : null;
  };

  /* The callouts in the slot, re-read only when the slot changes. */
  let anchorHost: HTMLElement | null = null;
  let anchors: HTMLElement[] = [];
  const placed = new Map<HTMLElement, number>();

  function placeAnchors(host: HTMLElement | null, camera: PerspectiveCamera) {
    if (host !== anchorHost) {
      anchorHost = host;
      const slot = host?.closest("[data-scene-slot]");
      anchors = slot
        ? Array.from(slot.querySelectorAll<HTMLElement>("[data-anchor]"))
        : [];
      placed.clear();
    }
    for (const el of anchors) {
      const id = el.dataset.anchor;
      if (!id || !isAnchor(id)) continue;
      const a = ANCHORS[id];
      point.set(a.x, a.y + LIFT[a.layer] * explode.value, a.z);
      unit.localToWorld(point).project(camera);
      const x = (point.x + 1) * 50;
      const y = (1 - point.y) * 50;
      const key = Math.round(x * 20) * 10000 + Math.round(y * 20);
      if (placed.get(el) === key) continue;
      placed.set(el, key);
      el.style.setProperty("--x", `${x.toFixed(2)}%`);
      el.style.setProperty("--y", `${y.toFixed(2)}%`);
    }
  }

  let driven = false;
  let lastDriven = 0;
  /** Whether a frame has been drawn yet. */
  let framed = false;

  /* The frame's easing, hoisted so a frame allocates nothing. */
  const step = { dt: 0, moving: true };
  const ease = (s: { value: number }, t: number, rate: number) => {
    if (step.moving) return approach(s, t, rate, step.dt);
    s.value = t;
    return false;
  };
  const keyList: { id: ControlId; control: ControlMesh }[] = [];
  for (const [id, control] of controls) {
    if (id !== "dial") keyList.push({ id, control });
  }

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number,
    host: HTMLElement | null
  ) {
    step.dt = Math.min(delta, 1 / 20);
    step.moving = motionOn();
    const moving = step.moving;
    let busy = false;

    // A fine pointer over the slot leans the unit a few degrees towards it,
    // unless the hand is turning it.
    const lean = moving && input.inside && !orbit.dragging;
    busy = ease(tiltX, lean ? input.px * 0.06 : 0, 0.08) || busy;
    busy = ease(tiltY, lean ? input.py * 0.04 : 0, 0.08) || busy;
    busy = ease(az, pose.azimuth, 0.07) || busy;
    busy = ease(el, pose.elevation, 0.07) || busy;
    const follow = orbit.dragging ? 0.35 : 0.12;
    busy = ease(turnAz, orbit.azimuth, follow) || busy;
    busy = ease(turnEl, orbit.elevation, follow) || busy;
    busy = ease(dist, pose.distance, 0.07) || busy;
    busy = ease(tx, pose.target[0], 0.07) || busy;
    busy = ease(ty, pose.target[1], 0.07) || busy;
    busy = ease(tz, pose.target[2], 0.07) || busy;
    // A hand on the teardown's lever moves faster than a page's change of pose.
    busy =
      ease(
        explode,
        explodeTarget,
        stageStore.getState().explode === null ? 0.06 : 0.16
      ) || busy;
    unit.rotation.set(tiltY.value, tiltX.value, 0);

    for (let i = 0; i < LAYERS.length; i++) {
      const layer = LAYERS[i];
      if (layer) layers[layer].position.y = LIFT[layer] * explode.value;
    }
    // From below there is no floor to cast on.
    shadow.visible = el.value + turnEl.value > 0.05;
    const open = explode.value > 0.01;
    for (let i = 0; i < inside.length; i++) {
      const mesh = inside[i];
      if (mesh) mesh.visible = open;
    }

    // The dial turns to its detent; the faders run to the program's levels.
    busy = ease(dialTurn, dialTarget, 0.22) || busy;
    if (dial) dial.rotation.y = dialTurn.value;
    const now = performance.now();
    // A motor test runs every fader to the top stop, the bottom, then home.
    const sweep = sweepStart < 0 ? -1 : now - sweepStart;
    if (sweep >= SWEEP_MS * 2) sweepStart = -1;
    for (let i = 0; i < faders.length; i++) {
      const fader = faders[i];
      if (!fader) continue;
      const level =
        sweep < 0 || sweep >= SWEEP_MS * 2
          ? (levels[i] ?? 0)
          : sweep < SWEEP_MS
            ? 1
            : 0;
      busy = ease(fader.x, faderX(level), sweep < 0 ? 0.12 : 0.2) || busy;
      fader.mesh.position.x = fader.x.value;
    }
    if (sweepStart >= 0) busy = true;

    // The name runs across the display a column at a time, then rests.
    if (marquee.start >= 0) {
      const at = moving
        ? Math.floor((now - marquee.start) / MARQUEE_MS)
        : marquee.steps;
      if (at >= marquee.steps) {
        marquee.start = -1;
        marquee.step = Infinity;
        paintDisplay();
      } else {
        busy = true;
        if (at !== marquee.step) {
          marquee.step = at;
          paintDisplay();
        }
      }
    }

    // Keys: pressed travel down, a hovered key lifts a hair.
    const { pressed, hovered } = unitStore.getState();
    for (let i = 0; i < keyList.length; i++) {
      const entry = keyList[i];
      if (!entry) continue;
      const { id, control } = entry;
      const target = pressed === id ? -TRAVEL : hovered === id ? HOVER_LIFT : 0;
      // Presses land at once; hover and release ease.
      if (pressed === id) control.depth.value = target;
      else busy = ease(control.depth, target, 0.3) || busy;
      control.object.position.y = control.base + control.depth.value;
    }

    const aspect = width / Math.max(1, height);
    homeAspect = aspect;
    const bearing = az.value + turnAz.value;
    // The hand never takes the camera under the floor or over the top; a
    // pose that is already outside the range (the underside) keeps its own.
    const height0 = el.value;
    const lo = Math.min(height0, ELEVATION_RANGE[0]);
    const hi = Math.max(height0, ELEVATION_RANGE[1]);
    const rise = Math.min(hi, Math.max(lo, height0 + turnEl.value));
    const c = Math.cos(rise);
    look.set(tx.value, ty.value, tz.value);
    eye.set(
      tx.value + dist.value * Math.sin(bearing) * c,
      ty.value + dist.value * Math.sin(rise),
      tz.value + dist.value * Math.cos(bearing) * c
    );
    // A slot narrower than the pose's drawing pulls the camera back to fit.
    const fit = Math.max(1, pose.aspect / aspect);
    eye.sub(look).multiplyScalar(fit).add(look);
    camera.fov = pose.fov;
    camera.aspect = aspect;
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    root.updateMatrixWorld();
    pickCamera = camera;
    framed = true;
    placeAnchors(host, camera);

    if (busy || delta < DRIVEN_DT) {
      lastDriven = now;
      if (!driven) onDriven((driven = true));
    } else if (driven && now - lastDriven > 500) {
      onDriven((driven = false));
    }
    settle(busy);
  }

  return {
    root,
    frame,
    attach,
    /**
     * Frees the GPU side. three.js uploads a disposed geometry, material or
     * texture again on its next draw, so a world disposed by a remount that
     * then comes back still renders.
     */
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const texture of textures) texture.dispose();
      // The instance buffers, which no geometry owns.
      for (const mesh of instanced) mesh.dispose();
    },
  };
}

function isAnchor(value: string): value is AnchorId {
  return Object.prototype.hasOwnProperty.call(ANCHORS, value);
}

/** The unit on its sweep: view 0 of the edition's viewport canvas. */
export function World() {
  const [driven, setDriven] = React.useState(true);
  const [world] = React.useState(() => createWorld(setDriven));
  const slot = useSceneSlot();
  React.useEffect(() => {
    const detach = world.attach();
    kick();
    return () => {
      detach();
      world.dispose();
    };
  }, [world]);
  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      world.frame(
        state.camera,
        state.size.width,
        state.size.height,
        delta,
        slot?.current ?? null
      );
    }
  });
  return (
    <>
      <primitive object={world.root} />
      <SceneMonitor paused={!driven} />
    </>
  );
}

import { LIGHT, STRENGTH, SUN_DIR } from "@/flavors/jacquard/lib/scene/light";
import {
  asSceneRoute,
  cellAt,
  decodeWeave,
  hotIds,
  MAX_IDS,
  poses,
  scrollWoven,
  type Weave,
} from "@/flavors/jacquard/lib/scene/poses";
import {
  cameraDistance,
  CH,
  CW,
  drapeAt,
  drapeZ,
  RIG_PITCH,
  RIG_Y,
  ROD_OVERHANG,
  ROD_Y,
} from "@/flavors/jacquard/lib/scene/projection";
import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshLambertMaterial,
  NearestFilter,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Intersection,
  type WebGLRenderer,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import type { sceneInspect } from "@/lib/scene/inspect";
import { dampKey } from "@/lib/scene/math";
import { input, sceneStore } from "@/lib/scene/store";

import { fragmentShader, vertexShader } from "./shaders";

/** How long the cloth takes to re-weave, rod to hem, after a route change. */
const WEAVE_SECONDS = 0.9;

/** Loom-state cloth is the same in both themes; only the light changes. */
const WEFT = "#cdccc4";
const WARP = "#2b2e33";
const LABEL = "#b8393f";
/** The yarns, spun brighter than the page's dyes so they read on the cloth. */
const YARNS = ["#4a66b3", "#b8393f", "#cfa634", "#8a5e3b", "#77519e"];

const EMPTY: Weave = {
  w: 1,
  h: 1,
  ids: [],
  kinds: [],
  rows: [],
  cells: ".",
  dyed: false,
};

function patternTexture(weave: Weave) {
  const data = new Uint8Array(weave.w * weave.h * 4);
  for (let y = 0; y < weave.h; y++) {
    for (let x = 0; x < weave.w; x++) {
      const id = cellAt(weave, x, y);
      const i = (y * weave.w + x) * 4;
      data[i] = id + 1;
      data[i + 1] = id >= 0 ? (weave.kinds[id] ?? 0) : 0;
      data[i + 3] = 255;
    }
  }
  const texture = new DataTexture(data, weave.w, weave.h, RGBAFormat);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  // Row 0 of the data is the pick nearest the rod; the shader counts rows down.
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The loom-state cloth: one plane woven in the fragment shader from the
 * page's weave, hanging from a rod. The pointer sends a ripple through it,
 * a drag turns it, and pointing at a pick or an end re-dyes those ends.
 * Every value is damped in `frame`, which reports when it has settled, so
 * nothing renders while the cloth is still.
 */
export function createWorld(
  renderer: WebGLRenderer,
  turn: ReturnType<typeof sceneInspect>
) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);

  // The inspect turns and zooms this group; the route's pose turns the rig in it.
  const turntable = new Group();
  const rig = new Group();
  rig.position.y = RIG_Y;
  turntable.add(rig);
  scene.add(turntable);

  const hot = new DataTexture(new Uint8Array(MAX_IDS * 4), MAX_IDS, 1);
  hot.magFilter = NearestFilter;
  hot.minFilter = NearestFilter;
  hot.needsUpdate = true;

  const uniforms = {
    uPattern: { value: patternTexture(EMPTY) },
    uHot: { value: hot },
    uSize: { value: new Vector2(1, 1) },
    uRepeat: { value: new Vector2(2, 8) },
    uWoven: { value: 1 },
    uDyed: { value: 0 },
    uAnyHot: { value: 0 },
    uIds: { value: MAX_IDS },
    uBroken: { value: -1 },
    uTime: { value: 0 },
    uAmp: { value: 0 },
    uRip: { value: new Vector2() },
    uDrape: { value: 1 },
    uCloth: { value: new Vector2(CW, CH) },
    uWeft: { value: new Color(WEFT) },
    uWarp: { value: new Color(WARP) },
    uLabel: { value: new Color(LABEL) },
    uYarn: { value: YARNS.map((c) => new Color(c)) },
    uSky: { value: new Color() },
    uFloor: { value: new Color() },
    uSun: { value: new Color() },
    uSunDir: { value: new Vector3(...SUN_DIR).normalize() },
  };

  const cloth = new Mesh(
    new PlaneGeometry(CW, CH, 60, 78),
    new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: DoubleSide,
    })
  );
  rig.add(cloth);

  const rodMaterial = new MeshLambertMaterial({ color: "#2a2d32" });
  const rod = new Mesh(
    new CylinderGeometry(0.035, 0.035, CW + ROD_OVERHANG * 2, 20).rotateZ(
      Math.PI / 2
    ),
    rodMaterial
  );
  rod.position.y = ROD_Y;
  rig.add(rod);
  const knobs = [-1, 1].map((side) => {
    const knob = new Mesh(new SphereGeometry(0.06, 16, 12), rodMaterial);
    knob.position.set(side * (CW / 2 + ROD_OVERHANG), ROD_Y, 0);
    rig.add(knob);
    return knob;
  });
  // The 404's snapped end: the broken column's warp, hanging slack from the
  // rod and curling below the fell. One tube, rebuilt only when the weave or
  // the route changes.
  const snap = new Mesh(new TubeGeometry(), rodMaterial);
  snap.visible = false;
  rig.add(snap);
  let snapKey = "";
  const buildSnap = (column: number) => {
    const key = `${column}:${weave.w}:${pose.repeat[0]}:${pose.drape}`;
    if (column < 0) {
      snap.visible = false;
      return;
    }
    snap.visible = true;
    if (key === snapKey) return;
    snapKey = key;
    const u = (column + 0.5) / (weave.w * pose.repeat[0]);
    const x = (u - 0.5) * CW;
    const points: Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const y = CH / 2 - (i / 6) * CH * 0.5;
      const [px, , pz] = drapeAt(x, y, pose.drape);
      points.push(new Vector3(px, y, pz + 0.01));
    }
    const [hx, , hz] = drapeAt(x, CH / 2 - CH * 0.5, pose.drape);
    const fell = CH / 2 - CH * 0.5;
    points.push(
      new Vector3(hx + 0.06, fell - 0.22, hz + 0.05),
      new Vector3(hx + 0.02, fell - 0.42, hz + 0.1),
      new Vector3(hx - 0.07, fell - 0.5, hz + 0.08)
    );
    snap.geometry.dispose();
    snap.geometry = new TubeGeometry(
      new CatmullRomCurve3(points),
      48,
      0.012,
      6,
      false
    );
  };

  // The shuttle: a wooden spindle that carries the weft. It rides the fell
  // while a cloth is being woven, crossing the cloth once per pick, and is
  // put away once the cloth is finished.
  const spindle: Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = i / 12;
    spindle.push(
      new Vector2(Math.sin(Math.PI * a) ** 0.7 * 0.042, (a - 0.5) * 0.46)
    );
  }
  const shuttleMaterial = new MeshLambertMaterial({ color: "#8a5e3b" });
  const shuttle = new Mesh(
    new LatheGeometry(spindle, 10).rotateZ(Math.PI / 2),
    shuttleMaterial
  );
  shuttle.scale.set(1, 1, 0.7);
  shuttle.visible = false;
  rig.add(shuttle);

  const hemi = new HemisphereLight("#ffffff", "#8a8a84", 1.3);
  const sun = new DirectionalLight("#fff8ee", 2);
  sun.position.set(...SUN_DIR);
  scene.add(hemi, sun);

  const light = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    const set = dark ? LIGHT.dark : LIGHT.light;
    // Night keeps the cloth readable on indigo: a cooler light, nearly as strong.
    const s = dark ? STRENGTH.dark : STRENGTH.light;
    uniforms.uSky.value.set(set.sky).multiplyScalar(s.sky * s.k);
    uniforms.uFloor.value.set(set.floor).multiplyScalar(s.floor * s.k);
    uniforms.uSun.value.set(set.sun).multiplyScalar(s.sun * s.k);
    hemi.color.set(set.sky);
    hemi.groundColor.set(set.floor);
    hemi.intensity = dark ? 0.9 : 1.3;
    sun.intensity = dark ? 1.3 : 2;
    // By night the iron rod would vanish into the indigo; it takes the soft ink.
    rodMaterial.color.set(
      dark ? tokenColor("--color-ink-soft", "#a9adbd") : "#2a2d32"
    );
    kick();
  };
  light();
  const offTheme = watchTheme(light);

  let weave: Weave = EMPTY;
  let board: string | null = null;
  let hovered: string | null = null;
  let pose = poses[asSceneRoute(sceneStore.getState().route)];

  const S = {
    yaw: pose.yaw,
    target: pose.yaw,
    drape: pose.drape,
    amp: 0,
    /** How far down the cloth is woven, 0..1, and where it is headed. */
    woven: 1,
    wovenTo: 1,
  };
  /** Picks down the whole cloth, every repeat counted. */
  const rows = () => weave.h * pose.repeat[1];
  const wovenTarget = () =>
    pose.scrolled && motionOn()
      ? scrollWoven(sceneStore.getState().progress, rows())
      : 1;
  let last = 0;
  let lastMoved = 0;
  let lastPx = 0;
  let lastPy = 0;
  const ray = new Raycaster();
  const ndc = new Vector2();
  const hits: Intersection[] = [];

  const paintHot = () => {
    const on = hotIds(weave, hovered);
    const data = hot.image.data;
    if (!data) return;
    for (let i = 0; i < MAX_IDS; i++) data[i * 4] = on.has(i) ? 255 : 0;
    hot.needsUpdate = true;
    uniforms.uAnyHot.value = on.size > 0 ? 1 : 0;
  };

  const setBoard = (next: string | null, animate: boolean) => {
    if (next === board) return;
    board = next;
    weave = decodeWeave(next) ?? EMPTY;
    uniforms.uPattern.value.dispose();
    uniforms.uPattern.value = patternTexture(weave);
    uniforms.uSize.value.set(weave.w, weave.h);
    uniforms.uDyed.value = weave.dyed ? 1 : 0;
    if (animate && motionOn()) S.woven = 0;
    paintHot();
  };

  const applyPose = () => {
    uniforms.uRepeat.value.set(pose.repeat[0], pose.repeat[1]);
    uniforms.uBroken.value = pose.broken ? Math.floor(weave.w * 0.55) : -1;
    buildSnap(uniforms.uBroken.value);
  };

  setBoard(sceneStore.getState().board, false);
  applyPose();

  const offStore = sceneStore.subscribe((state, prev) => {
    if (state.route !== prev.route) {
      pose = poses[asSceneRoute(state.route)];
      S.target = pose.yaw;
    }
    S.wovenTo = wovenTarget();
    if (state.board !== prev.board) setBoard(state.board, prev.board !== null);
    applyPose();
    if (state.hovered !== hovered) {
      hovered = state.hovered;
      paintHot();
      // Re-dyeing sends a small wave down from the rod.
      if (motionOn() && hovered) {
        uniforms.uRip.value.set(0, CH * 0.35);
        S.amp = Math.max(S.amp, 0.05);
      }
    }
    kick();
  });

  function ripple() {
    if (input.movedAt === lastMoved || !input.inside || turn.inspect.dragging)
      return;
    lastMoved = input.movedAt;
    const speed = Math.hypot(input.px - lastPx, input.py - lastPy);
    lastPx = input.px;
    lastPy = input.py;
    ndc.set(input.px, input.py);
    ray.setFromCamera(ndc, camera);
    hits.length = 0;
    const uv = ray.intersectObject(cloth, false, hits)[0]?.uv;
    if (!uv) return;
    uniforms.uRip.value.set((uv.x - 0.5) * CW, (uv.y - 0.5) * CH);
    S.amp = Math.min(0.14, S.amp + speed * 0.18);
  }

  /**
   * The shuttle on the fell: a scroll-woven cloth throws it once per pick, so
   * it crosses as each pick goes in; a re-weave throws it three times on the
   * way down. Hidden once the cloth is finished.
   */
  function placeShuttle() {
    const woven = uniforms.uWoven.value;
    shuttle.visible = woven < 0.999;
    if (!shuttle.visible) return;
    const throws = pose.scrolled ? rows() : 3;
    const at = woven * throws;
    const k = Math.floor(at);
    const f = at - k;
    const ease = f * f * (3 - 2 * f);
    const span = CW / 2 + 0.3;
    const x = (k % 2 === 0 ? -1 : 1) * span * (1 - 2 * ease);
    const y = CH / 2 - woven * CH;
    shuttle.position.set(
      x,
      y,
      drapeZ(Math.max(-CW / 2, Math.min(CW / 2, x)), y, S.drape) + 0.06
    );
  }

  function frame(width: number, height: number, time: number) {
    const dt = Math.min(Math.max(time - last, 0), 1 / 20);
    last = time;
    const live = motionOn();
    let busy = false;

    // The route's pose, damped; a drag, pinch or key turns the turntable round it.
    busy = turn.frame(turntable, dt);

    if (live) {
      // The inspect's own fling counts too: the clock sleeps only once both rest.
      busy = dampKey(S, "yaw", S.target, 0.14, dt) || busy;
      busy = dampKey(S, "drape", pose.drape, 0.08, dt) || busy;
      ripple();
      if (S.amp > 0) {
        S.amp *= Math.pow(0.95, dt * 60);
        if (S.amp < 0.002) S.amp = 0;
        else busy = true;
      }
      // The fell moves toward its target a pick at a time, no faster than a
      // whole re-weave, forward as the page is read and back up with it.
      if (S.woven !== S.wovenTo) {
        const step = dt / WEAVE_SECONDS;
        S.woven =
          S.woven < S.wovenTo
            ? Math.min(S.wovenTo, S.woven + step)
            : Math.max(S.wovenTo, S.woven - step);
        busy = true;
      }
    } else {
      S.yaw = S.target;
      S.drape = pose.drape;
      S.amp = 0;
      S.woven = 1;
      S.wovenTo = 1;
    }
    uniforms.uWoven.value = S.woven;
    placeShuttle();

    uniforms.uTime.value = time;
    uniforms.uAmp.value = S.amp;
    uniforms.uDrape.value = S.drape;
    rig.rotation.set(RIG_PITCH, S.yaw, 0);

    const aspect = width / Math.max(1, height);
    camera.aspect = aspect;
    camera.position.set(0, 0, cameraDistance(aspect));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
    settle(busy);
  }

  return {
    frame,
    dispose() {
      offStore();
      offTheme();
      // Geometry, materials and textures go with the renderer, as releaseGpu does.
      for (const mesh of [cloth, rod, snap, ...knobs]) mesh.geometry.dispose();
      cloth.material.dispose();
      rodMaterial.dispose();
      shuttle.geometry.dispose();
      shuttleMaterial.dispose();
      uniforms.uPattern.value.dispose();
      hot.dispose();
    },
  };
}

import {
  bendEnergy,
  bendGain,
  bendMoved,
  setBending,
} from "@/flavors/fiducial/lib/chamber/bend";
import {
  frameFor,
  plateToChamber,
  type Frame,
} from "@/flavors/fiducial/lib/chamber/frame";
import { onPageHover, pageHover } from "@/flavors/fiducial/lib/chamber/hover";
import {
  chamberModel,
  decodeBoard,
  eventItem,
  type ChamberModel,
} from "@/flavors/fiducial/lib/chamber/model";
import {
  integrate,
  POINTS,
  restField,
  ROW_FLOATS,
  TRACK_KIND,
} from "@/flavors/fiducial/lib/chamber/tracks";
import {
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  FloatType,
  Group,
  Mesh,
  NearestFilter,
  PlaneGeometry,
  RGBAFormat,
  ShaderMaterial,
  Vector2,
  Vector4,
  type PerspectiveCamera,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { probe, setProbeWanted } from "./pointer";

/** How far the camera slides with the pointer, chamber units. */
const DRIFT = 0.22;
/** How fast the camera follows, per second. */
const FOLLOW = 4.5;
/** Depth of the chamber body's front edge, in front of the front glass. */
const BODY_Z = 0.72;

const WINDOW_GLSL = /* glsl */ `
uniform vec4 uWindow;
uniform float uRadius;
float windowDistance(vec2 p) {
  vec2 q = abs(p - uWindow.xy) - (uWindow.zw - uRadius);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
}
`;

const PLANE_VERTEX = /* glsl */ `
varying vec2 vXY;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vXY = w.xy;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

/* The liquid, lit from behind through the window: brightest at the middle. */
const LIQUID_FRAGMENT = /* glsl */ `
${WINDOW_GLSL}
uniform vec3 uLit;
uniform vec3 uLiquid;
uniform vec3 uEdge;
varying vec2 vXY;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec2 d = (vXY - uWindow.xy) / uWindow.zw;
  float r = length(d);
  vec3 color = mix(uLit, uLiquid, smoothstep(0.0, 0.7, r));
  color = mix(color, uEdge, smoothstep(0.7, 1.05, r));
  // Film grain, fixed to the screen: it never crawls.
  color *= 1.0 + (hash12(floor(gl_FragCoord.xy)) - 0.5) * 0.035;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

/* The chamber body, nearer than the liquid: the window cut in it. */
const BODY_FRAGMENT = /* glsl */ `
${WINDOW_GLSL}
uniform vec3 uFilm;
uniform vec3 uRim;
uniform float uScale;
varying vec2 vXY;
void main() {
  float d = windowDistance(vXY * uScale);
  float aa = fwidth(d);
  float body = smoothstep(-aa, aa, d);
  float rim = (1.0 - smoothstep(0.0, aa * 2.2, abs(d + aa * 1.6))) * 0.7;
  float alpha = max(body, rim);
  if (alpha < 0.002) discard;
  vec3 color = mix(uRim, uFilm, body);
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`;

const TRACK_VERTEX = /* glsl */ `
uniform sampler2D uData;
uniform vec2 uResolution;
uniform float uDpr;
uniform float uActive;
attribute vec4 aRef;
attribute float aEvent;
varying float vAcross;
varying float vHalf;
varying float vFeather;
varying float vArc;
varying float vIon;
varying float vKind;
varying float vAlpha;
varying float vSeed;

vec4 at(float i, float row) {
  return texelFetch(uData, ivec2(int(i), int(row)), 0);
}

void main() {
  float i = aRef.x;
  float row = aRef.y;
  vec4 p = at(i, row);
  vec4 aux = at(i + ${POINTS}.0, row);
  vec4 pp = at(max(i - 1.0, 0.0), row);
  vec4 pn = at(min(i + 1.0, ${POINTS - 1}.0), row);
  mat4 mvp = projectionMatrix * modelViewMatrix;
  vec4 c = mvp * vec4(p.xyz, 1.0);
  vec4 cp = mvp * vec4(pp.xyz, 1.0);
  vec4 cn = mvp * vec4(pn.xyz, 1.0);
  vec2 half_res = uResolution * 0.5;
  vec2 dir = cn.xy / cn.w * half_res - cp.xy / cp.w * half_res;
  dir = length(dir) < 1e-5 ? vec2(1.0, 0.0) : normalize(dir);
  vec2 normal = vec2(-dir.y, dir.x);

  float kind = aRef.w;
  float ion = aux.x;
  float alive = aux.y;
  // Nearer the middle of the liquid is in focus; the glasses are sharp too.
  float depth = clamp((p.z + 0.62) / 1.24, 0.0, 1.0);
  float width = kind > 3.5 ? 0.7 : (kind < 0.5 ? 0.5 : 0.62) + ion * 0.9;
  width *= mix(0.8, 1.1, depth);
  float emph = 1.0;
  if (uActive >= 0.0 && kind < 3.5) {
    emph = abs(aEvent - uActive) < 0.5 ? 1.0 : 0.38;
    if (abs(aEvent - uActive) < 0.5) width *= 1.18;
  }
  float feather = 0.55 + (kind > 3.5 ? 0.0 : abs(p.z) * 1.4);
  vHalf = width * uDpr * alive;
  vFeather = feather * uDpr;
  float reach = (vHalf + vFeather) * alive;
  vAcross = aRef.z * reach;
  c.xy += normal * aRef.z * reach / half_res * c.w;
  vArc = p.w;
  vIon = ion;
  vKind = kind;
  vAlpha = mix(0.5, 1.0, depth) * emph;
  vSeed = row;
  gl_Position = c;
}
`;

const TRACK_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform float uPxUnit;
uniform float uDpr;
varying float vAcross;
varying float vHalf;
varying float vFeather;
varying float vArc;
varying float vIon;
varying float vKind;
varying float vAlpha;
varying float vSeed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  if (vHalf <= 0.0) discard;
  float across = abs(vAcross);
  float alpha;
  if (vKind > 3.5) {
    alpha = 1.0 - smoothstep(vHalf - vFeather * 0.5, vHalf + vFeather * 0.5, across);
  } else {
    // A chain of bubbles: denser and fuller where the particle is slow.
    float spacing = mix(2.3, 1.25, clamp(vIon * 5.0, 0.0, 1.0)) * uDpr;
    float t = vArc * uPxUnit / spacing;
    float cell = floor(t);
    float h = hash12(vec2(cell, vSeed));
    float present = step(h, mix(0.68, 0.97, clamp(vIon * 6.0, 0.0, 1.0)));
    float r = vHalf * (0.8 + 0.45 * hash12(vec2(vSeed, cell)));
    float along = (fract(t) - 0.5) * spacing;
    float d = length(vec2(along, across));
    float bead = present * (1.0 - smoothstep(r - vFeather, r + vFeather, d));
    float core = 0.42 * (1.0 - smoothstep(vHalf * 0.45 - vFeather * 0.5, vHalf * 0.45 + vFeather, across));
    alpha = max(bead, core);
  }
  alpha *= vAlpha;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uInk, alpha);
  #include <colorspace_fragment>
}
`;

type Built = {
  /** The board and plate shape it was built for. */
  board: string;
  frame: Frame;
  model: ChamberModel;
  liquid: Mesh<PlaneGeometry, ShaderMaterial>;
  body: Mesh<PlaneGeometry, ShaderMaterial>;
  tracks: Mesh<BufferGeometry, ShaderMaterial> | null;
  data: Float32Array;
  texture: DataTexture;
  /** Rows the field bends: everything but the fiducial crosses. */
  bent: number;
};

/** The ribbon for every track: two vertices per point, one quad per step. */
function trackGeometry(model: ChamberModel): BufferGeometry {
  const rows = model.tracks.length;
  const ref = new Float32Array(rows * POINTS * 2 * 4);
  const ev = new Float32Array(rows * POINTS * 2);
  const index: number[] = [];
  model.tracks.forEach((spec, row) => {
    const kind = TRACK_KIND[spec.kind];
    for (let i = 0; i < POINTS; i++) {
      for (let side = 0; side < 2; side++) {
        const v = (row * POINTS + i) * 2 + side;
        ref[v * 4] = i;
        ref[v * 4 + 1] = row;
        ref[v * 4 + 2] = side === 0 ? -1 : 1;
        ref[v * 4 + 3] = kind;
        ev[v] = spec.event;
      }
      if (i < POINTS - 1) {
        const a = (row * POINTS + i) * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  });
  const g = new BufferGeometry();
  // Positions are fetched from the data texture; this one only sizes the draw.
  g.setAttribute(
    "position",
    new Float32BufferAttribute(new Float32Array(rows * POINTS * 2 * 3), 3)
  );
  g.setAttribute("aRef", new Float32BufferAttribute(ref, 4));
  g.setAttribute("aEvent", new Float32BufferAttribute(ev, 1));
  g.setIndex(index);
  return g;
}

/**
 * The chamber as plain three.js under the shared R3F root: the lit liquid,
 * every track as a screen-space ribbon of bubbles read from one float
 * texture, and the chamber body in front with its window. The pointer
 * bends the field; the tracks are stepped again into the same buffer
 * while it does, then relax, and the clock sleeps. `attach` subscribes;
 * `detach` unsubscribes and frees every GPU resource, so a later `attach`
 * builds from nothing.
 */
export function createChamberWorld() {
  const root = new Group();
  const shared = {
    uWindow: { value: new Vector4(0, 0, 1, 1) },
    uRadius: { value: 0.3 },
  };
  const liquidUniforms = {
    ...shared,
    uLit: { value: new Color("#f2f3ee") },
    uLiquid: { value: new Color("#dfe1d9") },
    uEdge: { value: new Color("#c9cbc2") },
  };
  const bodyUniforms = {
    ...shared,
    uFilm: { value: new Color("#1b1b19") },
    uRim: { value: new Color("#1b1b19") },
    uScale: { value: 1 },
  };
  const trackUniforms = {
    uData: { value: new DataTexture() },
    uResolution: { value: new Vector2(1, 1) },
    uDpr: { value: 1 },
    uPxUnit: { value: 100 },
    uActive: { value: -1 },
    uInk: { value: new Color("#161615") },
  };
  const liquidMaterial = new ShaderMaterial({
    uniforms: liquidUniforms,
    vertexShader: PLANE_VERTEX,
    fragmentShader: LIQUID_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  const bodyMaterial = new ShaderMaterial({
    uniforms: bodyUniforms,
    vertexShader: PLANE_VERTEX,
    fragmentShader: BODY_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const trackMaterial = new ShaderMaterial({
    uniforms: trackUniforms,
    vertexShader: TRACK_VERTEX,
    fragmentShader: TRACK_FRAGMENT,
    // A ribbon faces whichever way its track runs.
    side: DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  let built: Built | null = null;
  let attached = false;
  let boardKey = "";
  let board = decodeBoard(null);
  let hovered = -1;
  let offStore = () => {};
  let offTheme = () => {};
  let offHover = () => {};
  const field = restField();
  /** Bend energy, 0..1: pumped by pointer travel, fading on its own. */
  let energy = 0;
  let bentGain = 0;
  let bentX = 0;
  let bentY = 0;
  const bentLast = { gain: 0, x: 0, y: 0 };
  const cam = { x: 0, y: 0 };
  /** Frames drawn since attach: the idle clock is measured by it. */
  let frames = 0;
  /** The item last told to the store, compared by reference. */
  let published: string | null = null;
  const at: [number, number] = [0, 0];

  function colors() {
    liquidUniforms.uLit.value.setStyle(
      tokenColor("--color-liquid-lit", "#f2f3ee")
    );
    liquidUniforms.uLiquid.value.setStyle(
      tokenColor("--color-liquid", "#dfe1d9")
    );
    liquidUniforms.uEdge.value.setStyle(
      tokenColor("--color-liquid-edge", "#c9cbc2")
    );
    bodyUniforms.uFilm.value.setStyle(tokenColor("--color-film", "#1b1b19"));
    bodyUniforms.uRim.value.setStyle(tokenColor("--color-rim", "#1b1b19"));
    trackUniforms.uInk.value.setStyle(tokenColor("--color-track", "#161615"));
    kick();
  }

  function free() {
    if (!built) return;
    root.remove(built.liquid, built.body);
    built.liquid.geometry.dispose();
    built.body.geometry.dispose();
    if (built.tracks) {
      root.remove(built.tracks);
      built.tracks.geometry.dispose();
    }
    built.texture.dispose();
    built = null;
    trackUniforms.uActive.value = -1;
    published = null;
  }

  /** Steps every bent track again in the current field. Allocates nothing. */
  function step(b: Built, all: boolean) {
    const { model, data } = b;
    const end = all ? model.tracks.length : b.bent;
    for (let row = 0; row < end; row++) {
      const spec = model.tracks[row];
      if (spec) integrate(spec, field, model.bounds, data, row);
    }
    b.texture.needsUpdate = true;
  }

  function build(frame: Frame) {
    free();
    const model = chamberModel(board.sources, frame.shape);
    const w = frame.window;
    shared.uWindow.value.set(w.cx, w.cy, w.hx, w.hy);
    shared.uRadius.value = w.r;
    bodyUniforms.uScale.value = frame.distance / (frame.distance - BODY_Z);

    // Wide enough to cover the plate with the camera slid to either side.
    const span = 1 + DRIFT * 1.5;
    const liquidPlane = new PlaneGeometry(
      frame.halfW * 2 * span,
      frame.halfH * 2 * span
    );
    const liquid = new Mesh(liquidPlane, liquidMaterial);
    liquid.renderOrder = 0;
    liquid.frustumCulled = false;
    const near = (frame.distance - BODY_Z) / frame.distance;
    const bodyPlane = new PlaneGeometry(
      frame.halfW * 2 * span * near,
      frame.halfH * 2 * span * near
    );
    bodyPlane.translate(0, 0, BODY_Z);
    const body = new Mesh(bodyPlane, bodyMaterial);
    body.renderOrder = 2;
    body.frustumCulled = false;
    root.add(liquid);

    const rows = model.tracks.length;
    const data = new Float32Array(Math.max(rows, 1) * ROW_FLOATS);
    const texture = new DataTexture(
      data,
      POINTS * 2,
      Math.max(rows, 1),
      RGBAFormat,
      FloatType
    );
    texture.magFilter = NearestFilter;
    texture.minFilter = NearestFilter;
    texture.needsUpdate = true;
    trackUniforms.uData.value = texture;

    let tracks: Mesh<BufferGeometry, ShaderMaterial> | null = null;
    if (rows > 0) {
      tracks = new Mesh(trackGeometry(model), trackMaterial);
      tracks.renderOrder = 1;
      tracks.frustumCulled = false;
      root.add(tracks);
    }
    root.add(body);
    let bent = rows;
    while (bent > 0 && model.tracks[bent - 1]?.kind === "fiducial") bent--;
    built = {
      board: boardKey,
      frame,
      model,
      liquid,
      body,
      tracks,
      data,
      texture,
      bent,
    };
    field.gain = 0;
    bentGain = 0;
    step(built, true);
  }

  function readStore() {
    const next = sceneStore.getState().board ?? "";
    if (next !== boardKey) {
      boardKey = next;
      board = decodeBoard(sceneStore.getState().board);
    }
  }

  function readHover() {
    hovered = pageHover();
    kick();
  }

  function attach() {
    if (attached) return;
    attached = true;
    setProbeWanted(true);
    offStore = sceneStore.subscribe((s, prev) => {
      if (s.board !== prev.board) {
        readStore();
        kick();
      }
    });
    offHover = onPageHover(readHover);
    offTheme = watchTheme(colors);
    readStore();
    hovered = pageHover();
    colors();
  }

  function detach() {
    if (!attached) return;
    attached = false;
    setProbeWanted(false);
    offStore();
    offTheme();
    offHover();
    offStore = () => {};
    offTheme = () => {};
    offHover = () => {};
    free();
    // Programs too: three compiles them again if this world is attached again.
    liquidMaterial.dispose();
    bodyMaterial.dispose();
    trackMaterial.dispose();
    boardKey = "";
    hovered = -1;
    energy = 0;
    field.gain = 0;
    bentGain = 0;
    setBending(false);
    cam.x = 0;
    cam.y = 0;
    frames = 0;
    settle(false);
  }

  /** The event the page asks for: a hovered key row wins over the page's own. */
  function wanted(): number {
    if (hovered >= 0) return hovered;
    return board.focus;
  }

  function placeCamera(camera: PerspectiveCamera, f: Frame) {
    const n = 0.1;
    const far = 40;
    const k = n / f.distance;
    if (camera.fov !== f.fov) camera.fov = f.fov;
    camera.position.set(cam.x, cam.y, f.distance);
    camera.rotation.set(0, 0, 0);
    camera.near = n;
    camera.far = far;
    // Off axis: the z = 0 plane stays where the poster draws it.
    camera.projectionMatrix.makePerspective(
      (-f.halfW - cam.x) * k,
      (f.halfW - cam.x) * k,
      (f.halfH - cam.y) * k,
      (-f.halfH - cam.y) * k,
      n,
      far
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dt: number,
    dpr = 1
  ) {
    if (!attached || !width || !height) return;
    frames++;
    // Compared by reference: no string is made per frame.
    const want = frameFor(width / height);
    if (!built || built.board !== boardKey || built.frame !== want) build(want);
    const b = built;
    if (!b) return;
    const f = b.frame;
    const t = Math.min(dt, 1 / 20);
    const live = motionOn();

    // The camera drifts against the pointer, so the depth shows.
    const tx = live && probe.inside ? -(probe.u - 0.5) * 2 * DRIFT : 0;
    const ty = live && probe.inside ? (probe.v - 0.5) * 2 * DRIFT * 0.6 : 0;
    const follow = 1 - Math.exp(-t * FOLLOW);
    cam.x += (tx - cam.x) * follow;
    cam.y += (ty - cam.y) * follow;
    const drifting = Math.abs(tx - cam.x) > 2e-4 || Math.abs(ty - cam.y) > 2e-4;
    if (!drifting) {
      cam.x = tx;
      cam.y = ty;
    }
    placeCamera(camera, f);

    trackUniforms.uResolution.value.set(width * dpr, height * dpr);
    trackUniforms.uDpr.value = dpr;
    trackUniforms.uPxUnit.value = (height * dpr) / 2 / f.halfH;

    const chosen = wanted();
    const shown = chosen < b.model.events.length ? chosen : -1;
    if (shown !== trackUniforms.uActive.value) {
      trackUniforms.uActive.value = shown;
      published = shown >= 0 ? eventItem(shown) : null;
      sceneStore.setState({ active: published });
    } else if (sceneStore.getState().active !== published) {
      // Something else reset it (a slot re-attached): say it again.
      sceneStore.setState({ active: published });
    }

    // Travel pumps the bend; it fades on its own, and the tracks relax.
    energy = bendEnergy(energy, live ? probe.travel : 0, t);
    probe.travel = 0;
    if (probe.inside) {
      plateToChamber(f, probe.u, probe.v, at);
      field.px = at[0];
      field.py = at[1];
    }
    field.gain = bendGain(energy, probe.pressed);
    // The tracks are stepped again only when the bend has moved enough to
    // show, which halves the work of a slow sweep; the last restep, at
    // rest, is always made.
    bentLast.gain = bentGain;
    bentLast.x = bentX;
    bentLast.y = bentY;
    if (bendMoved(field.gain, field.px, field.py, bentLast)) {
      bentGain = field.gain;
      bentX = field.px;
      bentY = field.py;
      step(b, false);
    }
    // While bent, the scene's frame-rate sampler is held (world.tsx): a
    // restep frame is the gesture's cost, not the device's pace.
    setBending(energy > 0);
    settle(energy > 0 || drifting);
  }

  return {
    root,
    attach,
    detach,
    frame,
    inspect: () => ({
      built: built !== null,
      attached,
      children: root.children.length,
      energy,
      gain: field.gain,
      camera: [cam.x, cam.y],
      frames,
    }),
    /** The stepped tracks, for tests: x, y, z and path per point. */
    data: () => built?.data ?? null,
    dispose: detach,
  };
}

export type ChamberWorld = ReturnType<typeof createChamberWorld>;

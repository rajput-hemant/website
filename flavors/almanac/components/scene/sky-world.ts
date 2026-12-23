import {
  aimFor,
  asSkyRoute,
  decodeBoard,
  ecliptic,
  fieldRadius,
  figureBounds,
  graticule,
  PLATE_ASPECT,
  PLATE_H,
  PLATE_W,
  starRadius,
  type Aim,
  type SkyRoute,
} from "@/flavors/almanac/lib/plate";
import { MAX_FOV, skyStore } from "@/flavors/almanac/lib/scene/sky-store";
import { direction, SPHERE, type Sky } from "@/flavors/almanac/lib/sky";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineSegments,
  PerspectiveCamera,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";

import { kick, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { input, sceneStore, type Tier } from "@/lib/scene/store";

/**
 * The live sky, without React: one Points draw for every star (figure stars
 * first, then the field, so a tier draws a prefix), one LineSegments for the
 * figures, one for the graticule. Geometry is built once per catalogue;
 * frames only write uniforms and the camera, and allocate nothing.
 */

/** Field stars drawn per tier: all of them at T2, the brighter part at T1. */
export const FIELD_PER_TIER: Record<1 | 2, number> = { 1: 1600, 2: 3600 };

/** How far the pointer moves the observer, in sky units at radius 50. */
const PARALLAX = 0.9;

const POINT_VERTEX = /* glsl */ `
attribute float aSize;
attribute float aRest;
attribute float aCon;
attribute float aRing;
uniform float uScale;
uniform float uPx;
uniform float uSel;
uniform float uLit;
uniform float uDraw;
uniform float uTime;
uniform float uTwinkle;
varying float vLit;
varying float vRing;
varying float vSize;
varying float vFaint;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float figure = step(0.0, aCon);
  float sel = figure * (1.0 - step(0.5, abs(aCon - uSel)));
  float lit = figure * (1.0 - step(0.5, abs(aCon - uLit)));
  vLit = max(sel * uDraw, lit);
  float size = max(1.4 * uPx, aSize * uScale * (aRest / max(-mv.z, 0.001)));
  // Field stars twinkle only while the reader moves the sky (uTwinkle eases
  // to 0 at rest, and the clock then sleeps).
  float phase = dot(position, vec3(12.9898, 78.233, 37.719));
  size *= 1.0 + uTwinkle * (1.0 - figure) * 0.22 * sin(uTime * 7.0 + phase);
  vSize = size;
  vRing = aRing * 2.0 * uPx;
  vFaint = mix(clamp(aSize * 0.32, 0.38, 1.0), 1.0, figure);
  gl_PointSize = size + vRing * 2.0 + 2.0;
}
`;

const POINT_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uGround;
uniform vec3 uAccent;
varying float vLit;
varying float vRing;
varying float vSize;
varying float vFaint;
void main() {
  float full = vSize + vRing * 2.0 + 2.0;
  float d = length(gl_PointCoord - 0.5) * full;
  float r = vSize * 0.5;
  float disc = 1.0 - smoothstep(r - 0.6, r + 0.6, d);
  float halo = step(0.01, vRing) * (1.0 - smoothstep(r + vRing - 0.6, r + vRing + 0.6, d));
  float alpha = max(disc * vFaint, halo);
  if (alpha < 0.01) discard;
  vec3 ink = mix(uInk, uAccent, vLit);
  gl_FragColor = vec4(mix(uGround, ink, disc), alpha);
  #include <colorspace_fragment>
  #include <premultiplied_alpha_fragment>
}
`;

const LINE_VERTEX = /* glsl */ `
attribute float aCon;
attribute float aT;
varying float vCon;
varying float vT;
void main() {
  vCon = aCon;
  vT = aT;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const LINE_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uSel;
uniform float uLit;
uniform float uDraw;
uniform float uBase;
varying float vCon;
varying float vT;
void main() {
  float sel = 1.0 - step(0.5, abs(vCon - uSel));
  float lit = 1.0 - step(0.5, abs(vCon - uLit));
  if (sel > 0.5 && vT > uDraw) discard;
  float on = max(sel, lit);
  gl_FragColor = vec4(mix(uInk, uAccent, on), mix(uBase, 0.92, on));
  #include <colorspace_fragment>
  #include <premultiplied_alpha_fragment>
}
`;

const GRID_VERTEX = /* glsl */ `
attribute float aAlpha;
varying float vAlpha;
void main() {
  vAlpha = aAlpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const GRID_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform float uOpacity;
varying float vAlpha;
void main() {
  gl_FragColor = vec4(uInk, vAlpha * uOpacity);
  #include <colorspace_fragment>
  #include <premultiplied_alpha_fragment>
}
`;

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const DEG = Math.PI / 180;

/** The figure a hovered `data-scene-item="con:<slug>"` names, or null. */
export const hoveredSlug = (hovered: string | null) =>
  hovered?.startsWith("con:") ? hovered.slice(4) : null;

/** Points: figure stars, then field stars; sizes in plate units. */
export function buildStars(sky: Sky) {
  const figureStars = sky.constellations.reduce(
    (n, c) => n + c.stars.length,
    0
  );
  const count = figureStars + sky.field.length;
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const rest = new Float32Array(count);
  const con = new Float32Array(count);
  const ring = new Float32Array(count);
  let i = 0;
  for (const c of sky.constellations) {
    for (const s of c.stars) {
      position.set([s.x * SPHERE, s.y * SPHERE, s.z * SPHERE], i * 3);
      size[i] = starRadius(s.mag) * 2;
      rest[i] = SPHERE;
      con[i] = c.index;
      ring[i] = 1;
      i++;
    }
  }
  for (const s of sky.field) {
    position.set([s.x * s.depth, s.y * s.depth, s.z * s.depth], i * 3);
    size[i] = fieldRadius(s) * 2;
    rest[i] = s.depth;
    con[i] = -1;
    ring[i] = 0;
    i++;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aSize", new BufferAttribute(size, 1));
  geometry.setAttribute("aRest", new BufferAttribute(rest, 1));
  geometry.setAttribute("aCon", new BufferAttribute(con, 1));
  geometry.setAttribute("aRing", new BufferAttribute(ring, 1));
  return { geometry, figureStars };
}

/**
 * Figure lines in drawing order: breadth first from alpha, each segment
 * carrying its share of the figure's length (aT), so the line shader can
 * draw a figure in as uDraw runs from 0 to 1.
 */
export function buildLines(sky: Sky) {
  const segments = sky.constellations.reduce((n, c) => n + c.edges.length, 0);
  const position = new Float32Array(segments * 6);
  const conAttr = new Float32Array(segments * 2);
  const t = new Float32Array(segments * 2);
  let k = 0;
  for (const c of sky.constellations) {
    const lengths = c.edges.map(([a, z]) => {
      const p = c.stars[a];
      const q = c.stars[z];
      return p && q ? Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) : 0;
    });
    const total = lengths.reduce((s, l) => s + l, 0) || 1;
    // Where each star is reached along the drawing, as a share of the total.
    const reached = new Map<number, number>([[0, 0]]);
    let run = 0;
    c.edges.forEach(([a, z], e) => {
      const p = c.stars[a];
      const q = c.stars[z];
      const from = reached.get(a) ?? run / total;
      run += lengths[e] ?? 0;
      const to = Math.max(from, run / total);
      reached.set(z, to);
      if (!p || !q) return;
      position.set(
        [
          p.x * SPHERE,
          p.y * SPHERE,
          p.z * SPHERE,
          q.x * SPHERE,
          q.y * SPHERE,
          q.z * SPHERE,
        ],
        k * 6
      );
      conAttr[k * 2] = c.index;
      conAttr[k * 2 + 1] = c.index;
      t[k * 2] = from;
      t[k * 2 + 1] = to;
      k++;
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aCon", new BufferAttribute(conAttr, 1));
  geometry.setAttribute("aT", new BufferAttribute(t, 1));
  geometry.setDrawRange(0, k * 2);
  return geometry;
}

/** Every figure's boundary box as segments, for the boundaries overlay. */
export function buildBounds(sky: Sky) {
  const all = sky.constellations.flatMap((c) => figureBounds(c));
  const segments = all.reduce((n, l) => n + Math.max(0, l.length - 1), 0);
  const position = new Float32Array(segments * 6);
  const alpha = new Float32Array(segments * 2).fill(1);
  const r = SPHERE * 1.2;
  let k = 0;
  for (const line of all) {
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1];
      const q = line[i];
      if (!p || !q) continue;
      position.set(
        [p.x * r, p.y * r, p.z * r, q.x * r, q.y * r, q.z * r],
        k * 6
      );
      k++;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aAlpha", new BufferAttribute(alpha, 1));
  geometry.setDrawRange(0, k * 2);
  return geometry;
}

/** The graticule as segments, with the equator and ecliptic stronger. */
export function buildGrid() {
  const { lines, equator } = graticule();
  // Finer than the plate's path, so the dashes come out near the plate's.
  const fine = ecliptic(24 * 48);
  const all: { line: typeof equator; alpha: number; dashed?: boolean }[] = [
    ...lines.map((line) => ({ line, alpha: 0.5 })),
    { line: equator, alpha: 1 },
    // Dashed, as the plate draws it: every other step is left out.
    { line: fine, alpha: 0.9, dashed: true },
  ];
  const segments = all.reduce((n, l) => n + Math.max(0, l.line.length - 1), 0);
  const position = new Float32Array(segments * 6);
  const alpha = new Float32Array(segments * 2);
  const r = SPHERE * 1.4;
  let k = 0;
  for (const { line, alpha: a, dashed } of all) {
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1];
      const q = line[i];
      if (!p || !q || (dashed && i % 2 === 0)) continue;
      position.set(
        [p.x * r, p.y * r, p.z * r, q.x * r, q.y * r, q.z * r],
        k * 6
      );
      alpha[k * 2] = a;
      alpha[k * 2 + 1] = a;
      k++;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aAlpha", new BufferAttribute(alpha, 1));
  geometry.setDrawRange(0, k * 2);
  return geometry;
}

const material = (
  vertexShader: string,
  fragmentShader: string,
  uniforms: ShaderMaterial["uniforms"]
) =>
  new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });

export type SkyWorld = ReturnType<typeof createSkyWorld>;

/** Writes label positions after a settle; the world calls it, never per frame. */
export type LabelSink = (
  project: (v: {
    x: number;
    y: number;
    z: number;
  }) => { x: number; y: number } | null,
  sky: Sky,
  showing: number,
  /** The size `project` measures in: the view's, which can lag the slot's. */
  frame: { width: number; height: number }
) => void;

export function createSkyWorld(
  options: { labels?: LabelSink; onSlew?: () => void } = {}
) {
  const root = new Group();
  const ink = new Color();
  const ground = new Color();
  const accent = new Color();

  const pointUniforms = {
    uInk: { value: ink },
    uGround: { value: ground },
    uAccent: { value: accent },
    uScale: { value: 1 },
    uPx: { value: 1 },
    uSel: { value: -9 },
    uLit: { value: -9 },
    uDraw: { value: 1 },
    uTime: { value: 0 },
    uTwinkle: { value: 0 },
  };
  const lineUniforms = {
    uInk: { value: ink },
    uAccent: { value: accent },
    uSel: pointUniforms.uSel,
    uLit: pointUniforms.uLit,
    uDraw: pointUniforms.uDraw,
    uBase: { value: 0.34 },
  };
  const gridUniforms = { uInk: { value: ink }, uOpacity: { value: 0.28 } };
  const boundUniforms = { uInk: { value: accent }, uOpacity: { value: 0.55 } };
  const pointMat = material(POINT_VERTEX, POINT_FRAGMENT, pointUniforms);
  const lineMat = material(LINE_VERTEX, LINE_FRAGMENT, lineUniforms);
  const gridMat = material(GRID_VERTEX, GRID_FRAGMENT, gridUniforms);
  const boundMat = material(GRID_VERTEX, GRID_FRAGMENT, boundUniforms);

  const grid = new LineSegments(buildGrid(), gridMat);
  grid.renderOrder = 0;
  grid.frustumCulled = false;
  root.add(grid);

  let sky: Sky | null = null;
  let stars: Points | null = null;
  let lines: LineSegments | null = null;
  let bounds: LineSegments | null = null;
  let figureStars = 0;
  let tier: Tier = 2;

  const drawRange = () => {
    if (!stars || !sky) return;
    const field = tier === 1 ? FIELD_PER_TIER[1] : FIELD_PER_TIER[2];
    stars.geometry.setDrawRange(
      0,
      figureStars + Math.min(field, sky.field.length)
    );
  };

  /** Built once per catalogue; a new catalogue disposes the old buffers. */
  function setSky(next: Sky | null) {
    if (next === sky) return;
    if (stars) {
      root.remove(stars);
      stars.geometry.dispose();
    }
    if (lines) {
      root.remove(lines);
      lines.geometry.dispose();
    }
    if (bounds) {
      root.remove(bounds);
      bounds.geometry.dispose();
    }
    stars = null;
    lines = null;
    bounds = null;
    sky = next;
    if (!sky) return;
    const built = buildStars(sky);
    figureStars = built.figureStars;
    stars = new Points(built.geometry, pointMat);
    stars.renderOrder = 2;
    stars.frustumCulled = false;
    lines = new LineSegments(buildLines(sky), lineMat);
    lines.renderOrder = 1;
    lines.frustumCulled = false;
    bounds = new LineSegments(buildBounds(sky), boundMat);
    bounds.renderOrder = 0;
    bounds.frustumCulled = false;
    root.add(lines, stars, bounds);
    drawRange();
    overlays();
  }

  /** The atlas's overlays: which layers draw, from the sky store. */
  function overlays() {
    const on = skyStore.getState().overlays;
    grid.visible = on.grid;
    if (lines) lines.visible = on.lines;
    if (bounds) bounds.visible = on.bounds;
    labelsDirty = true;
    kick();
  }

  // The view: where it looks now, where it is going, and how far through.
  const dir = new Vector3(0, 0, -1);
  const from = new Vector3(0, 0, -1);
  const to = new Vector3(0, 0, -1);
  const look = new Vector3();
  const offset = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const north = new Vector3(0, 1, 0);
  const probe = new Vector3();
  // Where it looks, in RA (hours) and Dec (degrees): the slew drives the
  // two axes of an equatorial mount, so north stays up and no path crosses
  // a pole, where a look-at camera would spin about its axis.
  let ra = 0;
  let dec = 0;
  let fromRa = 0;
  let fromDec = 0;
  let turnRa = 0;
  let toDec = 0;
  let fov = 46;
  let fromFov = 46;
  let toFov = 46;
  let slew = 1;
  let slewFor = 1;
  let drawAt = 0;
  let placed = false;
  let route: SkyRoute = "home";
  let selected = -9;
  let parallaxX = 0;
  let parallaxY = 0;
  let labelsDirty = true;
  let labelled = false;
  // The reader's turn of the view from the aim (the dome), damped.
  let lookRa = 0;
  let lookDec = 0;
  let wantRa = 0;
  let wantDec = 0;
  // The reader's field, as a multiple of the plate's, damped the same way.
  let zoom = 1;
  let wantZoom = 1;
  /** Takes the store's look, the short way round from where the view is. */
  const wantLook = (atRa: number, atDec: number) => {
    wantRa = lookRa + ((((atRa - lookRa) % 360) + 540) % 360) - 180;
    wantDec = atDec;
  };

  const point = (atRa: number, atDec: number) => {
    const a = atRa * 15 * DEG;
    const d = atDec * DEG;
    dir.set(
      -Math.cos(d) * Math.sin(a),
      Math.sin(d),
      -Math.cos(d) * Math.cos(a)
    );
  };

  const setTarget = (aim: Aim, instant: boolean) => {
    const d = direction(aim.ra, aim.dec);
    to.set(d.x, d.y, d.z);
    toFov = aim.fov;
    fromRa = ra;
    fromDec = dec;
    // The shorter way round in hours, across 0h when that is nearer.
    turnRa = ((((aim.ra - ra) % 24) + 36) % 24) - 12;
    toDec = aim.dec;
    if (instant || !placed) {
      ra = fromRa = aim.ra;
      dec = fromDec = aim.dec;
      turnRa = 0;
      point(ra, dec);
      from.copy(to);
      fov = fromFov = toFov;
      slew = 1;
      slewFor = 1;
      placed = true;
    } else {
      from.copy(dir);
      fromFov = fov;
      const angle = Math.acos(Math.min(1, Math.max(-1, from.dot(to))));
      slewFor = 0.9 + Math.min(1.4, angle * 0.75);
      slew = angle < 1e-4 && Math.abs(fromFov - toFov) < 1e-3 ? 1 : 0;
      if (slew < 1) options.onSlew?.();
    }
    // Nothing to draw in on the void: the sky is at rest on arrival.
    drawAt = selected < 0 ? 1 : 0;
    labelsDirty = true;
    kick();
  };

  /** Recomputes the aim from the page's board, the route and the finder. */
  function retarget(instant = false) {
    const s = sceneStore.getState();
    route = asSkyRoute(s.route);
    const chosen = skyStore.getState().chosen;
    const slug = chosen ?? decodeBoard(s.board);
    if (!sky) return;
    const aim = aimFor(sky, slug, route);
    const target =
      route === "void"
        ? null
        : (sky.constellations.find((c) => c.slug === slug) ??
          sky.constellations[0] ??
          null);
    const nextSelected = target ? target.index : -9;
    const d = direction(aim.ra, aim.dec);
    const same =
      placed &&
      !instant &&
      nextSelected === selected &&
      Math.abs(to.x * d.x + to.y * d.y + to.z * d.z - 1) < 1e-9 &&
      toFov === aim.fov;
    selected = nextSelected;
    pointUniforms.uSel.value = selected;
    if (!same) setTarget(aim, instant);
    else {
      // A new page can bring a new label layer for the same aim.
      labelsDirty = true;
      kick();
    }
  }

  function lit() {
    const slug = hoveredSlug(sceneStore.getState().hovered);
    const c =
      slug && sky ? sky.constellations.find((x) => x.slug === slug) : null;
    pointUniforms.uLit.value = c && c.index !== selected ? c.index : -9;
    kick();
  }

  function colours() {
    ink.set(tokenColor("--color-sky-ink", "#1b2233"));
    ground.set(tokenColor("--color-sky-ground", "#f1ece0"));
    accent.set(tokenColor("--color-sky-accent", "#a33a20"));
    kick();
  }

  /** Subscriptions, attached on mount and detached on cleanup. */
  function attach() {
    setSky(skyStore.getState().sky);
    tier = sceneStore.getState().tier || 2;
    drawRange();
    retarget(true);
    lit();
    colours();
    const offTheme = watchTheme(colours);
    const offScene = sceneStore.subscribe((s, prev) => {
      if (s.route !== prev.route || s.board !== prev.board) retarget();
      if (s.hovered !== prev.hovered) lit();
      if (s.tier !== prev.tier && s.tier) {
        tier = s.tier;
        drawRange();
        kick();
      }
    });
    const offSky = skyStore.subscribe((s, prev) => {
      if (s.sky !== prev.sky) {
        setSky(s.sky);
        retarget(true);
      } else if (s.chosen !== prev.chosen) retarget();
      if (s.overlays !== prev.overlays) overlays();
      if (s.look !== prev.look || s.zoom !== prev.zoom) {
        wantLook(s.look.ra, s.look.dec);
        wantZoom = s.zoom;
        options.onSlew?.();
        kick();
      }
    });
    wantLook(skyStore.getState().look.ra, skyStore.getState().look.dec);
    wantZoom = skyStore.getState().zoom;
    overlays();
    return () => {
      offScene();
      offSky();
      offTheme();
    };
  }

  let twinkle = 0;
  let twinkleTime = 0;

  /** One frame: the slew, the figure drawing in, the parallax, the camera. */
  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dpr: number,
    delta: number
  ) {
    const dt = Math.min(delta, 1 / 20);
    let busy = false;

    if (slew < 1) {
      slew = Math.min(1, slew + dt / slewFor);
      const e = easeInOut(slew);
      ra = (((fromRa + turnRa * e) % 24) + 24) % 24;
      dec = fromDec + (toDec - fromDec) * e;
      point(ra, dec);
      fov = fromFov + (toFov - fromFov) * e;
      busy = true;
      labelled = false;
    }
    // The reader's look, eased toward where the drag or the keys put it.
    const kl = 1 - Math.pow(1 - 0.16, dt * 60);
    lookRa += (wantRa - lookRa) * kl;
    lookDec += (wantDec - lookDec) * kl;
    zoom += (wantZoom - zoom) * kl;
    if (
      Math.abs(wantRa - lookRa) > 0.02 ||
      Math.abs(wantDec - lookDec) > 0.02 ||
      Math.abs(wantZoom - zoom) > 0.002
    ) {
      busy = true;
      labelled = false;
    } else {
      // At rest: fold the turn back into one circle, where nothing shows it.
      lookRa = wantRa = ((((wantRa + 180) % 360) + 360) % 360) - 180;
      lookDec = wantDec;
      zoom = wantZoom;
    }
    const cosDec = Math.max(0.25, Math.cos(dec * DEG));
    point(
      ra + lookRa / 15 / cosDec,
      Math.min(86, Math.max(-86, dec + lookDec))
    );

    // The figure draws in once the slew is half done.
    if (slew > 0.5) {
      drawAt = Math.min(1, drawAt + dt / 1.2);
      if (drawAt < 1) busy = true;
    }
    pointUniforms.uDraw.value = easeInOut(clamp01(drawAt));

    // The observer leans with the pointer; the figure's distance stays still.
    const tx = input.inside ? input.px : 0;
    const ty = input.inside ? input.py : 0;
    const k = 1 - Math.pow(1 - 0.08, dt * 60);
    parallaxX += (tx - parallaxX) * k;
    parallaxY += (ty - parallaxY) * k;
    if (Math.abs(tx - parallaxX) > 1e-4 || Math.abs(ty - parallaxY) > 1e-4) {
      busy = true;
    }
    right.crossVectors(dir, north).normalize();
    up.crossVectors(right, dir);
    offset
      .copy(right)
      .multiplyScalar(parallaxX * PARALLAX)
      .addScaledVector(up, parallaxY * PARALLAX * 0.6);
    camera.position.copy(offset);
    camera.up.copy(north);
    look.copy(dir).multiplyScalar(SPHERE);
    camera.lookAt(look);

    // viewTangents, inlined so a frame allocates nothing.
    const aspect = width / Math.max(1, height);
    const field = Math.min(MAX_FOV, fov * zoom);
    const ty0 = Math.tan((field * Math.PI) / 360);
    const tanY = aspect >= PLATE_ASPECT ? (ty0 * PLATE_ASPECT) / aspect : ty0;
    camera.fov = (Math.atan(tanY) * 360) / Math.PI;
    camera.aspect = aspect;
    camera.near = 0.1;
    camera.far = 80;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    pointUniforms.uPx.value = dpr;
    pointUniforms.uScale.value =
      Math.max(width / PLATE_W, height / PLATE_H) * dpr;

    // Twinkle while the sky moves; ease it out once it stops.
    const kt = 1 - Math.pow(1 - 0.12, dt * 60);
    twinkle += ((busy ? 1 : 0) - twinkle) * kt;
    if (!busy && twinkle < 0.01) twinkle = 0;
    if (twinkle > 0) twinkleTime = (twinkleTime + dt) % 1000;
    pointUniforms.uTwinkle.value = twinkle;
    pointUniforms.uTime.value = twinkleTime;

    if (!busy && (labelsDirty || !labelled) && sky && options.labels) {
      labelsDirty = false;
      labelled = true;
      const current = sky;
      options.labels(
        (v) => {
          probe.set(v.x, v.y, v.z).sub(camera.position);
          if (probe.dot(dir) <= 0) return null;
          probe.set(v.x, v.y, v.z).project(camera);
          return {
            x: ((probe.x + 1) / 2) * width,
            y: ((1 - probe.y) / 2) * height,
          };
        },
        current,
        selected,
        { width, height }
      );
    }

    settle(busy || twinkle > 0);
    return busy;
  }

  return {
    root,
    attach,
    frame,
    /** Labels follow the next settled frame (after a resize, for example). */
    relabel() {
      labelsDirty = true;
      kick();
    },
    get selected() {
      return selected;
    },
    get route() {
      return route;
    },
    get drawn() {
      return pointUniforms.uDraw.value;
    },
    dispose() {
      setSky(null);
      grid.geometry.dispose();
      pointMat.dispose();
      lineMat.dispose();
      gridMat.dispose();
      boundMat.dispose();
    },
  };
}

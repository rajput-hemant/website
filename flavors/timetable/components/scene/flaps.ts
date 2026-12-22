import { DRUM, stepToward } from "@/flavors/timetable/lib/board";
import { MODULE_GAP, MODULE_ROWS } from "@/flavors/timetable/lib/scene/poses";
import {
  CanvasTexture,
  DoubleSide,
  FrontSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
} from "three";

import { clamp01 } from "@/lib/scene/math";

/** Drum glyphs, then the same glyphs printed signal yellow. */
const N = DRUM.length;
export const COLS = 16;
export const ROWS = Math.ceil((N * 2) / COLS);
// Cells drawn large enough that the hero board, at DPR 2, minifies them.
const GW = 144;
const GH = 216;

/** Every glyph on one canvas texture; `draw` again once the real font loads. */
export function createAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = COLS * GW;
  canvas.height = ROWS * GH;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // three.js clamps to the renderer's maximum.
  texture.anisotropy = 16;
  const draw = (font: string) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawGlyphs(ctx, font);
    texture.needsUpdate = true;
  };
  return { texture, draw };
}

let shared: ReturnType<typeof createAtlas> | null = null;

/**
 * The session's one atlas: the indicator draws it (again once the real font
 * loads) and every view that prints glyphs samples the same texture.
 */
export function sharedAtlas() {
  shared ??= createAtlas();
  return shared;
}

function drawGlyphs(ctx: CanvasRenderingContext2D, font: string) {
  ctx.font = `700 ${GH * 0.62}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const ascent = ctx.measureText("H").actualBoundingBoxAscent;
  for (let k = 0; k < N * 2; k++) {
    const x = (k % COLS) * GW;
    const y = Math.floor(k / COLS) * GH;
    ctx.fillStyle = "#282f35";
    ctx.fillRect(x, y, GW, GH / 2);
    ctx.fillStyle = "#21272c";
    ctx.fillRect(x, y + GH / 2, GW, GH / 2);
    ctx.fillStyle = k >= N ? "#ffc20e" : "#f4f6f7";
    ctx.fillText(DRUM[k % N] ?? " ", x + GW / 2, y + GH / 2 + ascent / 2);
  }
}

const vertex = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec2 aSize;
  attribute vec2 aGlyph;
  attribute float aAngle;
  uniform float uPart;
  varying vec2 vUv;
  varying float vShade;
  varying vec2 vGlyph;

  void main() {
    vec3 p = vec3(position.xy * aSize, 0.0);
    float c = cos(aAngle);
    float s = sin(aAngle);
    p = vec3(p.x, p.y * c, p.y * s + (uPart > 1.5 ? 0.012 : 0.004));
    vUv = uv;
    vGlyph = aGlyph;
    // Edge-on flaps catch less light; the lower card sits in the hinge's shadow.
    vShade = uPart > 1.5 ? 1.0 - 0.45 * abs(s) : 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p + aOffset, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uPart;
  uniform vec2 uGrid;
  varying vec2 vUv;
  varying float vShade;
  varying vec2 vGlyph;

  void main() {
    bool back = uPart > 1.5 && !gl_FrontFacing;
    // Rounded: the interpolated varying can land a hair under a whole number
    // (63.99998 for 64), which put a row-start glyph at column 16 of the row
    // above and smeared the atlas edge across the flap.
    float glyph = floor((back ? vGlyph.y : vGlyph.x) + 0.5);
    float col = mod(glyph, uGrid.x);
    float row = floor(glyph / uGrid.x);
    float top = 1.0 - row / uGrid.y;
    float bottom = 1.0 - (row + 1.0) / uGrid.y;
    float mid = (top + bottom) * 0.5;
    float v;
    if (uPart < 0.5) v = mix(mid, top, vUv.y);
    else if (uPart < 1.5) v = mix(bottom, mid, vUv.y);
    else v = back ? mix(mid, bottom, vUv.y) : mix(mid, top, vUv.y);
    vec2 uv = vec2((col + vUv.x) / uGrid.x, v);
    vec3 color = texture2D(uAtlas, uv).rgb;
    float hinge = uPart > 0.5 && uPart < 1.5 ? smoothstep(0.0, 0.22, 1.0 - vUv.y) * 0.25 + 0.75 : 1.0;
    gl_FragColor = vec4(color * vShade * hinge, 1.0);
    #include <colorspace_fragment>
  }
`;

type Part = 0 | 1 | 2;

/** One half-card per module: a top half, a bottom half or the falling flap. */
function halfGeometry(part: Part, count: number) {
  const plane = new PlaneGeometry(1, 0.5 - 0.012);
  plane.translate(0, part === 1 ? -0.25 - 0.006 : 0.25 + 0.006, 0);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("uv", plane.getAttribute("uv"));
  geometry.instanceCount = count;
  const attr = (size: number) =>
    new InstancedBufferAttribute(new Float32Array(count * size), size);
  const attrs = {
    aOffset: attr(3),
    aSize: attr(2),
    aGlyph: attr(2),
    aAngle: attr(1),
  };
  geometry.setAttribute("aOffset", attrs.aOffset);
  geometry.setAttribute("aSize", attrs.aSize);
  geometry.setAttribute("aGlyph", attrs.aGlyph);
  geometry.setAttribute("aAngle", attrs.aAngle);
  return { geometry, attrs };
}

export type Module = {
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Glyph on show (bottom half and, until a flap starts, top half). */
  cur: number;
  /** Glyph the module is turning towards. */
  target: number;
  /** Glyph on the falling flap's back, while one is falling. */
  next: number | null;
  /** Scene time the current flap started, or the time it may start. */
  t0: number;
};

/**
 * Turns every module one frame on: a falling flap lands after `flip`
 * seconds, and a module off its target starts the next drum step. Returns
 * whether any is still turning and how many flaps landed (for the flutter).
 */
export function turnModules(modules: Module[], time: number, flip: number) {
  let busy = false;
  let steps = 0;
  for (const m of modules) {
    if (m.next !== null && time - m.t0 >= flip) {
      m.cur = m.next;
      m.next = null;
      m.t0 = time;
      steps++;
    }
    if (m.next === null && m.cur !== m.target && time >= m.t0) {
      m.next = stepToward(m.cur, m.target);
      m.t0 = time;
    }
    if (m.cur !== m.target || m.next !== null) busy = true;
  }
  return { busy, steps };
}

export type ModuleRow = { n: number; w: number; h: number; y: number };

/**
 * Every module on a face, top row first, and the 3 meshes that draw them:
 * the indicator's rows by default, or a view's own (a counter, say).
 */
export function createModules(
  atlas: Texture,
  rows: readonly ModuleRow[] = MODULE_ROWS,
  gap = MODULE_GAP
) {
  const modules: Module[] = [];
  rows.forEach((row, r) => {
    const span = row.n * row.w + (row.n - 1) * gap;
    for (let i = 0; i < row.n; i++) {
      modules.push({
        row: r,
        x: -span / 2 + row.w / 2 + i * (row.w + gap),
        y: row.y,
        w: row.w,
        h: row.h,
        cur: 0,
        target: 0,
        next: null,
        t0: 0,
      });
    }
  });

  const make = (part: Part) => {
    const { geometry, attrs } = halfGeometry(part, modules.length);
    const material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      side: part === 2 ? DoubleSide : FrontSide,
      uniforms: {
        uAtlas: { value: atlas },
        uPart: { value: part },
        uGrid: { value: [COLS, ROWS] },
      },
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    return { mesh, attrs };
  };
  const top = make(0);
  const bottom = make(1);
  const flap = make(2);
  const meshes = [top.mesh, bottom.mesh, flap.mesh];
  const parts = [top, bottom, flap];

  modules.forEach((m, i) => {
    for (const part of parts) {
      part.attrs.aOffset.setXYZ(i, m.x, m.y, 0);
      part.attrs.aSize.setXY(i, m.w, m.h);
    }
  });

  /** Shows or hides one row of modules (a mini board has no bottom row). */
  function setRowHidden(row: number, hidden: boolean) {
    modules.forEach((m, i) => {
      if (m.row !== row) return;
      for (const part of [top, bottom]) {
        part.attrs.aSize.setXY(i, hidden ? 0 : m.w, hidden ? 0 : m.h);
        part.attrs.aSize.needsUpdate = true;
      }
    });
  }

  const uploads = [
    top.attrs.aGlyph,
    bottom.attrs.aGlyph,
    flap.attrs.aGlyph,
    flap.attrs.aAngle,
    flap.attrs.aSize,
  ];
  // Signature of what the GPU holds: a module's glyph or a falling flap.
  let synced = -1;

  /**
   * Writes every module's glyphs and flap angle to the GPU attributes, only
   * when something changed: a flap falling, or a module landing since the
   * last upload. A pointer lean with no flips uploads nothing. Returns
   * whether it uploaded.
   */
  function sync(time: number, flipSeconds: number, force = false) {
    let falling = 0;
    let glyphs = 0;
    for (let i = 0; i < modules.length; i++) {
      const m = modules[i];
      if (!m) continue;
      if (m.next !== null) falling++;
      glyphs = (glyphs * 31 + m.cur + 1) % 1_000_000_007;
    }
    // A falling flap moves every frame; at rest, only a new glyph uploads.
    if (!force && falling === 0 && glyphs === synced) return false;
    synced = falling > 0 ? -1 : glyphs;
    for (let i = 0; i < modules.length; i++) {
      const m = modules[i];
      if (!m) continue;
      const next = m.next;
      top.attrs.aGlyph.setX(i, next === null ? m.cur : next);
      bottom.attrs.aGlyph.setX(i, m.cur);
      flap.attrs.aGlyph.setXY(i, m.cur, next ?? m.cur);
      const k = next === null ? 0 : clamp01((time - m.t0) / flipSeconds);
      flap.attrs.aAngle.setX(i, Math.PI * k * k);
      flap.attrs.aSize.setXY(
        i,
        next === null ? 0 : m.w,
        next === null ? 0 : m.h
      );
    }
    for (const a of uploads) a.needsUpdate = true;
    return true;
  }

  return { modules, meshes, sync, setRowHidden };
}

import { decodeBoard, sheetItem } from "@/flavors/ebru/lib/marbling/board";
import { MAX_INKS, MAX_OPS } from "@/flavors/ebru/lib/marbling/glsl";
import { onPageHover, pageHover } from "@/flavors/ebru/lib/marbling/hover";
import { OP_FLOATS, packOp } from "@/flavors/ebru/lib/marbling/marble";
import { channels } from "@/flavors/ebru/lib/marbling/pigments";
import { TALL, WHOLE, type Crop } from "@/flavors/ebru/lib/marbling/raster";
import { onRequest, takeRequest } from "@/flavors/ebru/lib/marbling/requests";
import {
  latestYear,
  sheetFor,
  type Sheet,
} from "@/flavors/ebru/lib/marbling/sheet";
import {
  Color,
  DataTexture,
  FloatType,
  Group,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type IUniform,
  type MagnificationTextureFilter,
  type TextureDataType,
  type WebGLRenderer,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import {
  ADVECT,
  COMPOSITE,
  DIVERGENCE,
  DROP,
  FULLSCREEN,
  GRADIENT,
  JACOBI,
  PATTERN,
  SPLAT,
} from "./bath-shaders";
import { stylus } from "./pointer";

/** How fast the size stills, per second: it is viscous, so quickly. */
const DAMP = 2.6;
/** Below this the bath is still and the clock may sleep. */
const STILL = 0.004;
/** Rows of the flow's grid; its columns follow the stage's aspect. */
const FLOW_ROWS: Record<1 | 2, number> = { 1: 64, 2: 96 };
/** Pressure iterations per frame. */
const JACOBI_STEPS: Record<1 | 2, number> = { 1: 10, 2: 20 };
/** The dye's density against the canvas, and its widest. */
const DYE_SCALE: Record<1 | 2, number> = { 1: 0.65, 2: 1 };
const DYE_MAX = 1600;
/** Seconds to lay a sheet on the bath, and to lift it off. */
const LAY = 0.32;
const PEEL = 0.5;
/** Seconds for a drop of the stylus to spread to its full size. */
const SPREAD = 0.45;
/** A drop's radius, in stage heights. */
const DROP_R = 0.055;
/** Seconds for the keyboard's comb to cross the bath. */
const COMB_TIME = 1.2;

/** What the bath needs of the renderer (a WebGLRenderer). */
export type Painter = Pick<
  WebGLRenderer,
  | "autoClear"
  | "clear"
  | "getClearAlpha"
  | "getClearColor"
  | "getRenderTarget"
  | "render"
  | "setClearColor"
  | "setRenderTarget"
>;

type Uniforms = Record<string, IUniform>;

type Pair = { read: WebGLRenderTarget; write: WebGLRenderTarget };

const target = (
  w: number,
  h: number,
  type: TextureDataType,
  filter: MagnificationTextureFilter = LinearFilter
) =>
  new WebGLRenderTarget(w, h, {
    type,
    format: RGBAFormat,
    minFilter: filter,
    magFilter: filter,
    depthBuffer: false,
  });

const pair = (w: number, h: number, type: TextureDataType): Pair => ({
  read: target(w, h, type),
  write: target(w, h, type),
});

const swap = (p: Pair) => {
  const t = p.read;
  p.read = p.write;
  p.write = t;
};

const material = (fragmentShader: string, uniforms: Uniforms) =>
  new ShaderMaterial({
    uniforms,
    vertexShader: FULLSCREEN,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });

/** One sheet ready for the bath: its packed ops, its inks and its timeline. */
type Ready = {
  sheet: Sheet;
  ops: Float32Array;
  count: number;
  inks: Vector3[];
  /** When each op starts and ends in the making, seconds; ends[count-1] is the whole. */
  starts: Float32Array;
  ends: Float32Array;
};

/** Seconds each kind of operation takes in the making. */
function timeline(sheet: Sheet, count: number) {
  const starts = new Float32Array(count);
  const ends = new Float32Array(count);
  const drops = sheet.drops;
  // The drops come quickly, a brush shaken over the bath: 1.1 to 2 s.
  const sprinkle = Math.min(2, Math.max(1.1, drops * 0.011));
  let t = 0;
  for (let i = 0; i < count; i++) {
    const op = sheet.ops[i];
    const span =
      !op || op.kind === "drop"
        ? sprinkle / Math.max(1, drops)
        : op.kind === "serpentine"
          ? 1.1
          : op.kind === "comb"
            ? 0.85
            : 0.7;
    starts[i] = t;
    t += span;
    ends[i] = t;
    // A breath between the stone and the first pass of a rake.
    if (op?.kind === "drop" && sheet.ops[i + 1]?.kind !== "drop") t += 0.25;
  }
  return { starts, ends };
}

/**
 * The size bath as plain three.js under the shared R3F root. The page's
 * sheet is made in it (the drops thrown, the rakes drawn) exactly as the
 * plates are pulled, by the same walk in a shader; then the size is a
 * fluid: the stylus and the comb drag it, a click lets a drop fall and
 * spread, and it stills. A new sheet (another page, a plate pointed at, or
 * "Pull again") is laid on the bath and lifted, taking the pattern with
 * it, and the next is made in the clean size. When nothing moves the world
 * says so and the clock sleeps. `attach` builds and subscribes; `detach`
 * unsubscribes and frees every target, material and texture, so a later
 * `attach` starts clean.
 */
export function createBathWorld() {
  const root = new Group();
  const passScene = new Scene();
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new PlaneGeometry(2, 2);
  const quad = new Mesh(geometry);
  quad.frustumCulled = false;
  passScene.add(quad);

  let built: {
    dye: Pair;
    /** Half the dye's density: the sheet while it is being made. */
    making: WebGLRenderTarget;
    velocity: Pair;
    pressure: Pair;
    divergence: WebGLRenderTarget;
    opsTexture: DataTexture;
    pattern: ShaderMaterial;
    splat: ShaderMaterial;
    advect: ShaderMaterial;
    divergenceM: ShaderMaterial;
    jacobi: ShaderMaterial;
    gradient: ShaderMaterial;
    drop: ShaderMaterial;
    composite: ShaderMaterial;
    display: Mesh;
    dyeSize: Vector2;
    flowSize: Vector2;
  } | null = null;

  let attached = false;
  let boardKey = "";
  let board = decodeBoard(null);
  let latest: number | null = null;
  let hovered = -1;
  const cache = new Map<number, Ready>();
  let offStore = () => {};
  let offTheme = () => {};
  let offHover = () => {};
  let offRequest = () => {};

  /* What the bath is doing. */
  type Phase = "idle" | "lay" | "peel" | "make";
  let phase: Phase = "idle";
  let phaseT = 0;
  /** The sheet in the bath (its board index), and the one asked for. */
  let inBath = -1;
  let next = -1;
  /** How fast the next making runs: 1 on a page's arrival, faster for a pointed-at plate. */
  let pace = 1;
  /** The pattern must be drawn into the dye again (exactly) this frame. */
  let redraw = false;
  /** The composite shows the half-density making, not the dye. */
  let rough = false;
  let clean = false;
  let energy = 0;
  let hurry = false;
  let dropT = -1;
  let dropGrown = 0;
  let inkTurn = 0;
  let combT = -1;
  let combX = 0;
  let frames = 0;
  let passes = 0;
  let published: string | null = null;
  let publishedIndex = -2;
  let aspect = 2;
  let sizeW = 0;
  let sizeH = 0;
  let sizeTier = 0;
  let crop: Crop = WHOLE;
  let wide = true;

  const dropAt = new Vector2();
  const dropInk = new Vector3();
  const sizeColour = new Vector3(0.91, 0.89, 0.83);
  const scratch: [number, number, number] = [0, 0, 0];
  const keepClear = new Color();
  const room = new Color(1, 1, 1);
  const windowTint = new Color(1, 1, 1);
  const sheetPaper = new Vector3(0.95, 0.92, 0.86);

  function readyOf(index: number): Ready | null {
    const cached = cache.get(index);
    if (cached) return cached;
    const source = board.sources[index];
    if (!source) return null;
    const sheet = sheetFor(source, index, latest);
    const count = Math.min(sheet.ops.length, MAX_OPS);
    const ops = new Float32Array(MAX_OPS * OP_FLOATS);
    for (let i = 0; i < count; i++) {
      const op = sheet.ops[i];
      if (op) packOp(op, ops, i);
    }
    const inks: Vector3[] = [];
    for (let i = 0; i < MAX_INKS; i++) {
      const ink = sheet.inks[i] ?? sheet.paper;
      channels(ink.hex, scratch);
      inks.push(new Vector3(scratch[0], scratch[1], scratch[2]));
    }
    const ready = { sheet, ops, count, inks, ...timeline(sheet, count) };
    cache.set(index, ready);
    return ready;
  }

  function build(w: number, h: number, tier: 1 | 2) {
    const dyeScale = Math.min(DYE_SCALE[tier], DYE_MAX / Math.max(1, w));
    const dw = Math.max(2, Math.round(w * dyeScale));
    const dh = Math.max(2, Math.round(h * dyeScale));
    const fh = FLOW_ROWS[tier];
    const fw = Math.max(8, Math.round(fh * (w / Math.max(1, h))));
    const dyeSize = new Vector2(dw, dh);
    const flowSize = new Vector2(fw, fh);
    const dye = pair(dw, dh, UnsignedByteType);
    const making = target(
      Math.max(2, Math.round(dw / 2)),
      Math.max(2, Math.round(dh / 2)),
      UnsignedByteType
    );
    const velocity = pair(fw, fh, HalfFloatType);
    const pressure = pair(fw, fh, HalfFloatType);
    const divergence = target(fw, fh, HalfFloatType, NearestFilter);
    const opsTexture = new DataTexture(
      new Float32Array(MAX_OPS * OP_FLOATS),
      MAX_OPS * 2,
      1,
      RGBAFormat,
      FloatType
    );
    opsTexture.minFilter = NearestFilter;
    opsTexture.magFilter = NearestFilter;
    opsTexture.needsUpdate = true;
    const flowTexel = new Vector2(1 / fw, 1 / fh);
    const dx = 1 / fh;
    const inks: Vector3[] = [];
    for (let i = 0; i < MAX_INKS; i++) inks.push(new Vector3());
    const pattern = material(PATTERN, {
      uOps: { value: opsTexture },
      uCount: { value: 0 },
      uDone: { value: 0 },
      uPartial: { value: 0 },
      uInks: { value: inks },
      uPaper: { value: sizeColour },
      uCrop: { value: new Vector4(0, 0, 2, 1) },
      uPx: { value: new Vector2(2 / dw, 1 / dh) },
      uClean: { value: 0 },
    });
    const splat = material(SPLAT, {
      uVelocity: { value: null },
      uFrom: { value: new Vector2() },
      uTo: { value: new Vector2() },
      uForce: { value: new Vector2() },
      uRadius: { value: 0.02 },
      uTines: { value: 1 },
      uGap: { value: 0.04 },
      uRadial: { value: 0 },
      uAspect: { value: aspect },
    });
    const advect = material(ADVECT, {
      uVelocity: { value: null },
      uSource: { value: null },
      uDt: { value: 0 },
      uAspect: { value: aspect },
      uKeep: { value: 1 },
    });
    const divergenceM = material(DIVERGENCE, {
      uVelocity: { value: null },
      uTexel: { value: flowTexel },
      uDx: { value: dx },
    });
    const jacobi = material(JACOBI, {
      uPressure: { value: null },
      uDivergence: { value: divergence.texture },
      uTexel: { value: flowTexel },
      uDx: { value: dx },
    });
    const gradient = material(GRADIENT, {
      uPressure: { value: null },
      uVelocity: { value: null },
      uTexel: { value: flowTexel },
      uDx: { value: dx },
    });
    const drop = material(DROP, {
      uSource: { value: null },
      uCenter: { value: dropAt },
      uGrow: { value: 0 },
      uInk: { value: dropInk },
      uAspect: { value: aspect },
    });
    const composite = material(COMPOSITE, {
      uDye: { value: dye.read.texture },
      uPressure: { value: pressure.read.texture },
      uDyeTexel: { value: new Vector2(1 / dw, 1 / dh) },
      uPTexel: { value: new Vector2(1 / fw, 1 / fh) },
      uAspect: { value: aspect },
      uHeight: { value: 0.0045 },
      uStylus: { value: new Vector3(0.5, 0.5, 0) },
      uLay: { value: 0 },
      uPeel: { value: 0 },
      uSheetPaper: { value: sheetPaper },
      uRoom: { value: room },
      uWindow: { value: windowTint },
      uMeniscus: { value: 0.0016 },
    });
    const display = new Mesh(geometry, composite);
    display.frustumCulled = false;
    root.add(display);
    built = {
      dye,
      making,
      velocity,
      pressure,
      divergence,
      opsTexture,
      pattern,
      splat,
      advect,
      divergenceM,
      jacobi,
      gradient,
      drop,
      composite,
      display,
      dyeSize,
      flowSize,
    };
  }

  function free() {
    if (!built) return;
    const b = built;
    for (const p of [b.dye, b.velocity, b.pressure]) {
      p.read.dispose();
      p.write.dispose();
    }
    b.divergence.dispose();
    b.making.dispose();
    b.opsTexture.dispose();
    for (const m of [
      b.pattern,
      b.splat,
      b.advect,
      b.divergenceM,
      b.jacobi,
      b.gradient,
      b.drop,
      b.composite,
    ]) {
      m.dispose();
    }
    b.display.removeFromParent();
    built = null;
    uploaded = null;
    rough = false;
  }

  function colours() {
    const size = new Color(tokenColor("--color-size", "#e8e2d3"));
    sizeColour.set(size.r, size.g, size.b);
    room.setStyle(tokenColor("--color-bath-room", "#ffffff"));
    windowTint.setStyle(tokenColor("--color-bath-window", "#ffffff"));
    redraw = true;
    kick();
  }

  function readStore() {
    const nextBoard = sceneStore.getState().board ?? "";
    if (nextBoard === boardKey) return;
    boardKey = nextBoard;
    board = decodeBoard(nextBoard);
    latest = latestYear(board.sources);
    cache.clear();
    // A new page: its sheet lies on the bath as its poster drew it, and is
    // lifted and made again.
    inBath = -1;
    next = -1;
    phase = "idle";
    pace = 1;
    uploaded = null;
  }

  /** The sheet the page asks for: a pointed-at plate wins over the page's own. */
  function wanted(): number {
    if (hovered >= 0 && hovered < board.sources.length) return hovered;
    if (board.focus >= 0) return board.focus;
    return board.sources.length > 0 ? 0 : -1;
  }

  function attach() {
    if (attached) return;
    attached = true;
    offStore = sceneStore.subscribe((s, prev) => {
      if (s.board !== prev.board) {
        readStore();
        kick();
      }
      if (s.tier > 0 && s.tier < prev.tier) {
        hurry = true;
        kick();
      }
    });
    offHover = onPageHover(() => {
      hovered = pageHover();
      pace = 2.6;
      kick();
    });
    offRequest = onRequest(() => kick());
    offTheme = watchTheme(colours);
    readStore();
    hovered = pageHover();
    colours();
  }

  function detach() {
    if (!attached) return;
    attached = false;
    offStore();
    offTheme();
    offHover();
    offRequest();
    offStore = () => {};
    offTheme = () => {};
    offHover = () => {};
    offRequest = () => {};
    free();
    cache.clear();
    sizeW = sizeH = sizeTier = 0;
    boardKey = "";
    board = decodeBoard(null);
    hovered = -1;
    phase = "idle";
    phaseT = 0;
    inBath = -1;
    next = -1;
    energy = 0;
    dropT = -1;
    combT = -1;
    hurry = false;
    published = null;
    publishedIndex = -2;
    frames = 0;
    settle(false);
  }

  /* ---- passes ---- */

  let gl: Painter | null = null;
  let uploaded: Ready | null = null;

  function run(m: ShaderMaterial, to: WebGLRenderTarget) {
    if (!gl) return;
    quad.material = m;
    gl.setRenderTarget(to);
    gl.render(passScene, eye);
    passes++;
  }

  function zero(p: Pair) {
    if (!gl) return;
    gl.setRenderTarget(p.read);
    gl.clear(true, false, false);
    gl.setRenderTarget(p.write);
    gl.clear(true, false, false);
  }

  /** The sheet's pattern (done ops, and the next at partial) into the dye. */
  /**
   * The sheet's pattern (done ops, and the next at partial) into the dye,
   * or, while it is being made (`rough`), into the half-density target the
   * composite shows meanwhile, one sample a pixel: every frame of the
   * making walks the whole sheet, so it walks an eighth as much, and the
   * finished sheet is drawn at full density, edges smoothed, once.
   */
  function drawPattern(
    ready: Ready | null,
    done: number,
    partial: number,
    rough = false
  ) {
    if (!built) return;
    const u = built.pattern.uniforms;
    setU(u, "uClean", clean || !ready ? 1 : 0);
    if (ready) {
      if (uploaded !== ready) {
        // Only when the sheet changes: the ops are the same every frame.
        built.opsTexture.image.data = ready.ops;
        built.opsTexture.needsUpdate = true;
        uploaded = ready;
      }
      setU(u, "uCount", ready.count);
      setU(u, "uDone", done);
      setU(u, "uPartial", partial);
      const inks: unknown = u.uInks?.value;
      if (Array.isArray(inks)) {
        for (let i = 0; i < MAX_INKS; i++) {
          const to: unknown = inks[i];
          const from = ready.inks[i];
          if (to instanceof Vector3 && from) to.copy(from);
        }
      }
    }
    const c: unknown = u.uCrop?.value;
    if (c instanceof Vector4) c.set(crop.x0, crop.y0, crop.x1, crop.y1);
    const px: unknown = u.uPx?.value;
    if (px instanceof Vector2) {
      // A rough frame takes one sample a pixel (a zero px); the made
      // sheet smooths its edges.
      if (rough) px.set(0, 0);
      else
        px.set(
          (crop.x1 - crop.x0) / built.dyeSize.x,
          (crop.y1 - crop.y0) / built.dyeSize.y
        );
    }
    if (rough) {
      run(built.pattern, built.making);
      return;
    }
    run(built.pattern, built.dye.write);
    swap(built.dye);
  }

  function setU(u: Uniforms, name: string, value: number) {
    const slot = u[name];
    if (slot) slot.value = value;
  }

  function setTex(u: Uniforms, name: string, t: WebGLRenderTarget) {
    const slot = u[name];
    if (slot) slot.value = t.texture;
  }

  function v2(u: Uniforms, name: string, x: number, y: number) {
    const slot: unknown = u[name]?.value;
    if (slot instanceof Vector2) slot.set(x, y);
  }

  /** A stroke of the stylus (or comb) from (x0,y0) to (x1,y1) over dt. */
  function stroke(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    tines: number,
    dt: number
  ) {
    if (!built) return;
    const u = built.splat.uniforms;
    const dx = (x1 - x0) * aspect;
    const dy = y1 - y0;
    const speed = Math.hypot(dx, dy) / Math.max(dt, 1 / 120);
    // The size is drawn along at the stylus's pace, a little less.
    const cap = Math.min(1, 2.5 / Math.max(speed, 1e-6));
    v2(u, "uFrom", x0, y0);
    v2(u, "uTo", x1, y1);
    v2(
      u,
      "uForce",
      (dx / Math.max(dt, 1 / 120)) * 0.75 * cap,
      (dy / Math.max(dt, 1 / 120)) * 0.75 * cap
    );
    setU(u, "uRadius", tines > 1 ? 0.011 : 0.016);
    setU(u, "uTines", tines);
    setU(u, "uGap", 0.045);
    setU(u, "uRadial", 0);
    setTex(u, "uVelocity", built.velocity.read);
    run(built.splat, built.velocity.write);
    swap(built.velocity);
    energy = 1;
  }

  function radial(x: number, y: number, strength: number) {
    if (!built) return;
    const u = built.splat.uniforms;
    v2(u, "uFrom", x, y);
    v2(u, "uTo", x, y);
    setU(u, "uRadius", DROP_R * 1.4);
    setU(u, "uRadial", strength);
    setTex(u, "uVelocity", built.velocity.read);
    run(built.splat, built.velocity.write);
    swap(built.velocity);
    energy = 1;
  }

  /** One step of the flow, and the dye carried by it. */
  function flow(dt: number, tier: 1 | 2) {
    if (!built) return;
    const b = built;
    const a = b.advect.uniforms;
    setU(a, "uDt", dt);
    setU(a, "uKeep", Math.exp(-dt * DAMP));
    setTex(a, "uVelocity", b.velocity.read);
    setTex(a, "uSource", b.velocity.read);
    run(b.advect, b.velocity.write);
    swap(b.velocity);
    setTex(b.divergenceM.uniforms, "uVelocity", b.velocity.read);
    run(b.divergenceM, b.divergence);
    for (let i = 0; i < JACOBI_STEPS[tier]; i++) {
      setTex(b.jacobi.uniforms, "uPressure", b.pressure.read);
      run(b.jacobi, b.pressure.write);
      swap(b.pressure);
    }
    setTex(b.gradient.uniforms, "uPressure", b.pressure.read);
    setTex(b.gradient.uniforms, "uVelocity", b.velocity.read);
    run(b.gradient, b.velocity.write);
    swap(b.velocity);
    setU(a, "uKeep", 1);
    setTex(a, "uVelocity", b.velocity.read);
    setTex(a, "uSource", b.dye.read);
    run(b.advect, b.dye.write);
    swap(b.dye);
  }

  /** The drop spreading: the ring of area it gained since the last frame. */
  function spread(dt: number) {
    if (!built || dropT < 0) return;
    dropT = Math.min(SPREAD, dropT + dt);
    const t = dropT / SPREAD;
    const eased = 1 - (1 - t) * (1 - t) * (1 - t);
    const r2 = DROP_R * DROP_R * eased;
    const grow = r2 - dropGrown;
    dropGrown = r2;
    if (grow > 0) {
      const u = built.drop.uniforms;
      setU(u, "uGrow", grow);
      setTex(u, "uSource", built.dye.read);
      run(built.drop, built.dye.write);
      swap(built.dye);
    }
    if (dropT >= SPREAD) dropT = -1;
  }

  function startDrop(x: number, y: number) {
    const ready = readyOf(inBath);
    if (!ready) return;
    const ink =
      ready.sheet.inks[inkTurn % Math.max(1, ready.sheet.inks.length)] ??
      ready.sheet.paper;
    inkTurn++;
    channels(ink.hex, scratch);
    dropInk.set(scratch[0], scratch[1], scratch[2]);
    dropAt.set(x, y);
    dropT = 0;
    dropGrown = 0;
    radial(x, y, 0.35);
  }

  /** Where the making is at time t: ops done, and the next one's share. */
  function progress(
    ready: Ready,
    t: number,
    out: { done: number; partial: number }
  ) {
    const { starts, ends, count } = ready;
    let done = 0;
    while (done < count && (ends[done] ?? 0) <= t) done++;
    out.done = done;
    if (done >= count) {
      out.partial = 0;
      return;
    }
    const s = starts[done] ?? 0;
    const e = ends[done] ?? s;
    const f = e > s ? Math.max(0, Math.min(1, (t - s) / (e - s))) : 0;
    // Rakes ease in and out; a drop spreads quickly, then slowly.
    const op = ready.sheet.ops[done];
    out.partial =
      op?.kind === "drop" ? 1 - (1 - f) * (1 - f) : f * f * (3 - 2 * f);
  }
  const at = { done: 0, partial: 0 };

  function tick(
    width: number,
    height: number,
    delta: number,
    renderer?: Painter
  ) {
    if (!attached || !width || !height) return;
    frames++;
    const tier = sceneStore.getState().tier === 2 ? 2 : 1;
    aspect = width / height;
    const nowWide = aspect > 1.25;
    if (!built || width !== sizeW || height !== sizeH || tier !== sizeTier) {
      sizeW = width;
      sizeH = height;
      sizeTier = tier;
      free();
      build(width, height, tier);
      redraw = true;
      if (built) {
        for (const m of [
          built.splat,
          built.advect,
          built.drop,
          built.composite,
        ])
          setU(m.uniforms, "uAspect", aspect);
      }
    }
    if (nowWide !== wide || !built) redraw = true;
    wide = nowWide;
    crop = wide ? WHOLE : TALL;
    const b = built;
    if (!b || !renderer) return;
    gl = renderer;

    const dt = Math.min(delta, 1 / 20);
    const live = motionOn();
    const hurried = hurry || !live;
    hurry = false;

    // What the page wants in the bath.
    const chosen = wanted();
    if (chosen !== publishedIndex) {
      published = chosen >= 0 ? sheetItem(chosen) : null;
      publishedIndex = chosen;
      sceneStore.setState({ active: published });
    } else if (sceneStore.getState().active !== published) {
      sceneStore.setState({ active: published });
    }
    const asked = takeRequest();
    if (chosen !== next || asked === "again") {
      next = chosen;
      if (inBath === -1 && phase === "idle" && asked !== "again") {
        // First sight: the sheet lies on the bath as the poster drew it;
        // it is lifted, and made again in the clean size.
        inBath = chosen;
        redraw = true;
      }
      phase = "lay";
      phaseT = 0;
      if (asked === "again") pace = 1;
    }

    const autoClear = renderer.autoClear;
    const alpha = renderer.getClearAlpha();
    const before = renderer.getRenderTarget();
    renderer.getClearColor(keepClear);
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);

    const c = b.composite.uniforms;
    let lay = 0;
    let peel = 0;
    if (phase !== "idle") {
      phaseT += dt * (phase === "make" ? pace : Math.max(1, pace * 0.6));
      if (hurried) phaseT = Infinity;
    }
    if (phase === "lay") {
      lay = Math.min(1.05, phaseT / LAY);
      if (phaseT >= LAY) {
        // Covered: the sheet takes the ink; the size beneath is clean.
        phase = "peel";
        phaseT = hurried ? Infinity : 0;
        const old = readyOf(inBath);
        if (old) {
          channels(old.sheet.paper.hex, scratch);
          sheetPaper.set(
            scratch[0] ** 2.2,
            scratch[1] ** 2.2,
            scratch[2] ** 2.2
          );
        }
        inBath = next;
        clean = true;
        rough = false;
        drawPattern(null, 0, 0);
        zero(b.velocity);
        zero(b.pressure);
        clean = false;
      } else if (inBath >= 0) {
        const old = readyOf(inBath);
        if (old) {
          channels(old.sheet.paper.hex, scratch);
          sheetPaper.set(
            scratch[0] ** 2.2,
            scratch[1] ** 2.2,
            scratch[2] ** 2.2
          );
        }
      }
    }
    if (phase === "peel") {
      lay = 1.05;
      peel = Math.min(1.05, phaseT / PEEL);
      if (phaseT >= PEEL) {
        phase = "make";
        phaseT = hurried ? Infinity : 0;
        lay = 0;
        peel = 0;
      }
    }
    if (phase === "make") {
      const ready = readyOf(inBath);
      if (!ready) {
        phase = "idle";
        rough = false;
        clean = true;
        drawPattern(null, 0, 0);
        clean = false;
      } else {
        progress(ready, phaseT, at);
        rough = at.done < ready.count;
        drawPattern(ready, at.done, at.partial, rough);
        if (at.done >= ready.count) {
          phase = "idle";
          pace = 1;
        }
      }
      redraw = false;
    } else if (redraw && phase === "idle") {
      rough = false;
      const ready = readyOf(inBath);
      drawPattern(ready, ready?.count ?? 0, 0);
      redraw = false;
    } else if (redraw && phase === "lay") {
      rough = false;
      const ready = readyOf(inBath);
      drawPattern(ready, ready?.count ?? 0, 0);
      redraw = false;
    }

    // The hand in the bath (only once the sheet is made and lying still).
    const working = phase === "idle" && live;
    if (stylus.stroke) {
      if (working)
        stroke(
          stylus.x0,
          stylus.y0,
          stylus.x1,
          stylus.y1,
          stylus.comb ? 5 : 1,
          dt
        );
      stylus.stroke = false;
    }
    if (stylus.drop) {
      if (working) startDrop(stylus.dx, stylus.dy);
      stylus.drop = false;
    }
    if (working && asked === "drop") {
      // The keyboard's drops fall along a golden walk over the bath.
      const k = inkTurn + 1;
      startDrop(
        0.18 + ((k * 0.618034) % 1) * 0.64,
        0.22 + ((k * 0.381966) % 1) * 0.56
      );
    }
    if (working && asked === "comb") {
      combT = 0;
      combX = 0.04;
    }
    if (combT >= 0) {
      if (!working) combT = -1;
      else {
        combT = Math.min(COMB_TIME, combT + dt);
        const x = 0.04 + (combT / COMB_TIME) * 0.92;
        // Nine tines across the bath, drawn left to right.
        const u = b.splat.uniforms;
        setU(u, "uGap", 1 / 9);
        stroke(combX, 0.5, x, 0.5, 9, dt);
        setU(u, "uGap", 0.045);
        combX = x;
        if (combT >= COMB_TIME) combT = -1;
      }
    }
    spread(hurried ? SPREAD : dt);

    energy *= Math.exp(-dt * DAMP);
    const flowing = energy > STILL;
    if (flowing) flow(dt, tier);
    else if (energy > 0) {
      // Still: the flow is cleared, so the next wake starts at rest.
      energy = 0;
      zero(b.velocity);
      zero(b.pressure);
    }

    setU(c, "uLay", lay);
    setU(c, "uPeel", peel);
    const st: unknown = c.uStylus?.value;
    if (st instanceof Vector3)
      st.set(stylus.px, stylus.py, stylus.inside && working ? 1 : 0);
    setTex(c, "uDye", rough ? b.making : b.dye.read);
    setTex(c, "uPressure", b.pressure.read);

    renderer.setRenderTarget(before);
    renderer.setClearColor(keepClear, alpha);
    renderer.autoClear = autoClear;
    gl = null;

    const moving = phase !== "idle" || flowing || dropT >= 0 || combT >= 0;
    settle(moving);
  }

  return {
    root,
    attach,
    detach,
    frame: tick,
    inspect: () => ({
      attached,
      built: built !== null,
      phase,
      inBath,
      next,
      energy,
      frames,
      passes,
      cached: cache.size,
      rough,
      dye: built ? [built.dyeSize.x, built.dyeSize.y] : null,
      flow: built ? [built.flowSize.x, built.flowSize.y] : null,
    }),
    dispose: detach,
  };
}

export type BathWorld = ReturnType<typeof createBathWorld>;

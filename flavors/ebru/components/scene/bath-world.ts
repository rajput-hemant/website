import { firstBand, nextBand } from "@/flavors/ebru/lib/bands";
import { decodeBoard, sheetItem } from "@/flavors/ebru/lib/marbling/board";
import { MAX_INKS, MAX_OPS } from "@/flavors/ebru/lib/marbling/glsl";
import { onPageHover, pageHover } from "@/flavors/ebru/lib/marbling/hover";
import { keptNow, setKept } from "@/flavors/ebru/lib/marbling/kept";
import { OP_FLOATS, packOp } from "@/flavors/ebru/lib/marbling/marble";
import { channels } from "@/flavors/ebru/lib/marbling/pigments";
import { TALL, WHOLE, type Crop } from "@/flavors/ebru/lib/marbling/raster";
import {
  onRecipe,
  recipeState,
  setRecipe,
} from "@/flavors/ebru/lib/marbling/recipe-store";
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
  ADVECT_DYE,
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
/**
 * The dye's density against the canvas, its widest, and (on the lighter
 * tier) its most pixels: a phone's small stage is drawn at the canvas's
 * full density, a large one on a slow machine is thinned to fit.
 */
const DYE_SCALE: Record<1 | 2, number> = { 1: 1, 2: 1 };
const DYE_MAX = 1600;
const DYE_PIXELS: Record<1 | 2, number> = { 1: 420_000, 2: Infinity };
/** Seconds to lay a sheet on the bath, and to lift it off. */
const LAY = 0.55;
const PEEL = 0.7;
/** Seconds for a drop of the stylus to spread to its full size. */
const SPREAD = 0.45;
/** A drop's radius, in stage heights. */
const DROP_R = 0.055;
const WARM_DONE = 6;
/** Seconds for the keyboard's comb to cross the bath. */
const COMB_TIME = 1.2;
/** Milliseconds between looks at a fence. */
const POLL = 16;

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
> &
  Partial<Pick<WebGLRenderer, "compileAsync" | "getContext">>;

/** A fence after some GPU work; null where the GL has none (done at once). */
type Fence = { gl: WebGL2RenderingContext; sync: WebGLSync } | null;

function fenceOn(r: Painter): Fence {
  const gl = r.getContext?.();
  if (
    typeof WebGL2RenderingContext === "undefined" ||
    !(gl instanceof WebGL2RenderingContext)
  )
    return null;
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return sync ? { gl, sync } : null;
}

/** Whether the work before `f` is done (without waiting for it). */
function passed(f: Fence) {
  if (!f || f.gl.isContextLost()) return true;
  if (f.gl.getSyncParameter(f.sync, f.gl.SYNC_STATUS) !== f.gl.SIGNALED)
    return false;
  f.gl.deleteSync(f.sync);
  return true;
}

function dropFence(f: Fence) {
  if (f && !f.gl.isContextLost()) f.gl.deleteSync(f.sync);
}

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
    /** The dye's own advection: a sharper read than the flow's. */
    advectDye: ShaderMaterial;
    divergenceM: ShaderMaterial;
    jacobi: ShaderMaterial;
    gradient: ShaderMaterial;
    drop: ShaderMaterial;
    composite: ShaderMaterial;
    display: Mesh;
    /** One mesh a pass, for compiling them all before the first frame. */
    warmScene: Scene;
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
  let offRecipe = () => {};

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
  /**
   * Before the bath first shows: 0, the programs are handed to the driver
   * (in parallel where it can, without waiting on them); 1, waiting for
   * them; 2, the walk drawn once, one pixel, on its own (a software GL
   * compiles a shader at its first draw, and the walk's is the long one);
   * 3, every other pass drawn once, one pixel; 4, the page's sheet drawn
   * rough (`primed`), as it will lie on the bath at first sight; 5,
   * waiting for that; then done. Each step runs between frames and the
   * next waits on a fence, so the page never waits on the compile. The
   * page's poster shows meanwhile (`data-eb-bath` on the root says the
   * bath is drawn). A resize keeps the programs and shows at once; a
   * detach starts over.
   */
  let warmStep = 0;
  /** The sheet the warm-up drew rough into the making (-1: none). */
  let primed = -1;
  /**
   * How many of the sheet in the bath's operations are made into the dye
   * (-1: all). A page with a recipe holds the making at its reader's step
   * (`recipe-store.ts`); every other page makes the whole sheet.
   */
  let madeTo = -1;
  /** Operations done in the frame the making last drew. */
  let makingDone = 0;
  /** The recipe's limit the bath last saw. */
  let seenLimit = -1;
  /** A sheet is being pulled: once lifted, the size is left clean. */
  let pulling = false;
  /** A pull asked while the sheet was being made, taken once it is made. */
  let pullQueued = false;
  /** The reader worked the bath since it last stilled; and a copy is due. */
  let worked = false;
  let keepWanted = false;
  /** Seconds of the reader's work since the last copy was kept. */
  let keptAt = 0;
  let emptied = false;
  /** The reader's pull wants a flat frame drawn and copied (see `capture`). */
  let captureWanted = false;
  /** The made sheet being drawn at full density, in bands between frames. */
  let finishing: Ready | null = null;
  let finishRow = 0;
  let bandRows = 0;
  /** The renderer, kept for the GPU work done between frames. */
  let owner: Painter | null = null;
  /** The work between frames: its generation (a new one cancels), its fence. */
  let offGen = 0;
  let offFence: Fence = null;
  let clean = false;
  let energy = 0;
  let hurry = false;
  let dropT = -1;
  let dropGrown = 0;
  let inkTurn = 0;
  let combT = -1;
  let combX = 0;
  /** The keyboard's pass: nine tines through the middle, or one stylus line. */
  let combTines = 9;
  let combY = 0.5;
  let lineTurn = 0;
  /** When the last frame of a lay, a peel or a making was drawn (0: none since rest). */
  let wallAt = 0;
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

  /** The targets for a stage of w by h at a tier, and their sizes. */
  /** How far the bath may make sheet `index`: the recipe's step for the page's own. */
  function limitFor(index: number, ready: Ready): number {
    const { limit } = recipeState();
    if (index !== board.focus || limit < 0) return ready.count;
    return Math.min(limit, ready.count);
  }

  /** The operations in the dye for `ready` once made. */
  function doneOf(ready: Ready): number {
    return madeTo < 0 ? ready.count : Math.min(madeTo, ready.count);
  }

  /** When in the making the first `n` operations are done. */
  function timeAt(ready: Ready, n: number): number {
    return n <= 0 ? 0 : (ready.ends[Math.min(n, ready.count) - 1] ?? 0);
  }

  /**
   * The recipe moved on (or back) a step: a step further makes on from
   * where the bath is; a step back lays a sheet on and lifts it, taking
   * the pattern, and makes again up to the step. A reader who has taken
   * the bath (worked it with a tool) keeps it as it is.
   */
  function followRecipe() {
    const { limit, taken } = recipeState();
    if (limit === seenLimit) return;
    seenLimit = limit;
    if (taken || emptied || pulling) return;
    if (inBath < 0 || inBath !== board.focus) return;
    if (phase === "lay" || phase === "peel") return;
    const ready = readyOf(inBath);
    if (!ready) return;
    const lim = limitFor(inBath, ready);
    const at = phase === "make" ? makingDone : doneOf(ready);
    if (lim < at) {
      next = inBath;
      phase = "lay";
      phaseT = 0;
      pace = 1.6;
    } else if (lim > at && phase === "idle") {
      stopFinish();
      phase = "make";
      phaseT = timeAt(ready, at);
      pace = 1;
    }
  }

  function targetsFor(w: number, h: number, tier: 1 | 2) {
    const dyeScale = Math.min(
      DYE_SCALE[tier],
      DYE_MAX / Math.max(1, w),
      Math.sqrt(DYE_PIXELS[tier] / Math.max(1, w * h))
    );
    const dw = Math.max(2, Math.round(w * dyeScale));
    const dh = Math.max(2, Math.round(h * dyeScale));
    const fh = FLOW_ROWS[tier];
    const fw = Math.max(8, Math.round(fh * (w / Math.max(1, h))));
    return {
      dyeSize: new Vector2(dw, dh),
      flowSize: new Vector2(fw, fh),
      dye: pair(dw, dh, UnsignedByteType),
      making: target(
        Math.max(2, Math.round(dw / 2)),
        Math.max(2, Math.round(dh / 2)),
        UnsignedByteType
      ),
      velocity: pair(fw, fh, HalfFloatType),
      pressure: pair(fw, fh, HalfFloatType),
      divergence: target(fw, fh, HalfFloatType, NearestFilter),
    };
  }

  function freeTargets(b: NonNullable<typeof built>) {
    for (const p of [b.dye, b.velocity, b.pressure]) {
      p.read.dispose();
      p.write.dispose();
    }
    b.divergence.dispose();
    b.making.dispose();
  }

  /**
   * A new size or tier: new targets, the same programs. The materials are
   * kept, so nothing is compiled again (a software GL takes a good part of
   * a second a program); the uniforms that follow the size are set anew.
   */
  function resize(w: number, h: number, tier: 1 | 2) {
    const b = built;
    if (!b) return;
    stopFinish();
    rough = false;
    primed = -1;
    freeTargets(b);
    Object.assign(b, targetsFor(w, h, tier));
    const { x: dw, y: dh } = b.dyeSize;
    const { x: fw, y: fh } = b.flowSize;
    for (const m of [b.divergenceM, b.jacobi, b.gradient]) {
      v2(m.uniforms, "uTexel", 1 / fw, 1 / fh);
      setU(m.uniforms, "uDx", 1 / fh);
    }
    setTex(b.jacobi.uniforms, "uDivergence", b.divergence);
    v2(b.composite.uniforms, "uDyeTexel", 1 / dw, 1 / dh);
    v2(b.advectDye.uniforms, "uTexel", 1 / dw, 1 / dh);
    v2(b.composite.uniforms, "uPTexel", 1 / fw, 1 / fh);
    setTex(b.composite.uniforms, "uDye", b.dye.read);
    setTex(b.composite.uniforms, "uPressure", b.pressure.read);
  }

  function build(w: number, h: number, tier: 1 | 2) {
    const { dyeSize, flowSize, dye, making, velocity, pressure, divergence } =
      targetsFor(w, h, tier);
    const { x: dw, y: dh } = dyeSize;
    const { x: fw, y: fh } = flowSize;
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
    const advectDye = material(ADVECT_DYE, {
      // The same arrays the pattern reads: the sheet's own inks and paper.
      uInks: { value: inks },
      uPaper: { value: sizeColour },
      uVelocity: { value: null },
      uSource: { value: null },
      uTexel: { value: new Vector2(1 / dw, 1 / dh) },
      uDt: { value: 0 },
      uAspect: { value: aspect },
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
    // Hidden until every program is compiled and has drawn once (warm).
    display.visible = warmStep >= WARM_DONE;
    root.add(display);
    const passes = [
      pattern,
      composite,
      splat,
      advect,
      advectDye,
      divergenceM,
      jacobi,
      gradient,
      drop,
    ];
    const warmScene = new Scene();
    for (const m of passes) {
      const mesh = new Mesh(geometry, m);
      mesh.frustumCulled = false;
      warmScene.add(mesh);
    }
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
      advectDye,
      divergenceM,
      jacobi,
      gradient,
      drop,
      composite,
      display,
      warmScene,
      dyeSize,
      flowSize,
    };
  }

  function free() {
    if (!built) return;
    const b = built;
    freeTargets(b);
    b.opsTexture.dispose();
    for (const m of [
      b.pattern,
      b.splat,
      b.advect,
      b.advectDye,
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
    stopFinish();
    cancelOff();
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
    // A new page: its sheet lies on the bath made, as its poster drew it.
    inBath = -1;
    next = -1;
    phase = "idle";
    pace = 1;
    uploaded = null;
    madeTo = -1;
    seenLimit = recipeState().limit;
    pulling = false;
    emptied = false;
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
    delete document.documentElement.dataset.ebStill;
    offStore = sceneStore.subscribe((s, prev) => {
      if (s.board !== prev.board) {
        readStore();
        kick();
      }
      if (s.tier > 0 && s.tier < prev.tier) {
        hurry = true;
        kick();
      }
      // Stepped down to the poster: say so on the stage.
      if (s.tier === 0 && prev.tier > 0)
        document.documentElement.dataset.ebStill = "";
      else if (s.tier > 0) delete document.documentElement.dataset.ebStill;
    });
    offHover = onPageHover(() => {
      hovered = pageHover();
      pace = 2.6;
      kick();
    });
    offRequest = onRequest(() => kick());
    offRecipe = onRecipe(() => kick());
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
    offRecipe();
    offRecipe = () => {};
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
    if (pullQueued) {
      pullQueued = false;
      setRecipe({ waiting: false });
    }
    energy = 0;
    dropT = -1;
    combT = -1;
    hurry = false;
    madeTo = -1;
    makingDone = 0;
    seenLimit = -1;
    pulling = false;
    emptied = false;
    captureWanted = false;
    published = null;
    publishedIndex = -2;
    frames = 0;
    // The programs went with the materials: a later attach warms again.
    warmStep = 0;
    primed = -1;
    owner = null;
    delete document.documentElement.dataset.ebBath;
    worked = false;
    keepWanted = false;
    keptAt = 0;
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

  /**
   * The sheet's pattern (done ops, and the next at partial). `rough`: into
   * the half-density target the composite shows while a sheet is made, one
   * sample a pixel (an eighth of the walk), whole, every frame of the
   * making. `band`: the finished sheet at full density, edges smoothed,
   * rows `from` to `from + rows` into the dye's write side (a band a frame,
   * so no frame walks the whole sheet at full density). `whole`: the dye
   * at once; only a clean bath (no walk) is drawn so.
   */
  function drawPattern(
    ready: Ready | null,
    done: number,
    partial: number,
    mode: "rough" | "band" | "whole",
    from = 0,
    rows = 0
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
      if (mode === "rough") px.set(0, 0);
      else
        px.set(
          (crop.x1 - crop.x0) / built.dyeSize.x,
          (crop.y1 - crop.y0) / built.dyeSize.y
        );
    }
    if (mode === "rough") {
      run(built.pattern, built.making);
      return;
    }
    const to = built.dye.write;
    if (mode === "band") {
      to.scissor.set(0, from, built.dyeSize.x, rows);
      to.scissorTest = true;
      run(built.pattern, to);
      to.scissorTest = false;
      return;
    }
    run(built.pattern, to);
    swap(built.dye);
  }

  /**
   * GPU work between frames: `task` is called once the work it issued last
   * time is done (a fence, polled; never waited on), with how long that
   * took, and returns whether it issued more. Drawing into targets between
   * frames, not onto the canvas, lets the page go on while the GPU works
   * (the canvas is read back at the frame's commit on a software GL, which
   * would wait for everything queued).
   */
  function runOff(task: (took: number, first: boolean) => boolean) {
    cancelOff();
    const gen = offGen;
    let issued = -1;
    let looks = 0;
    const next = () => {
      if (gen !== offGen) return;
      looks++;
      if (!passed(offFence)) {
        setTimeout(next, POLL);
        return;
      }
      offFence = null;
      const r = owner;
      if (!r || !built) return;
      const took = issued < 0 ? -1 : performance.now() - issued;
      const before = r.getRenderTarget();
      const autoClear = r.autoClear;
      r.autoClear = false;
      gl = r;
      const more = task(took, looks === 1);
      gl = null;
      r.setRenderTarget(before);
      r.autoClear = autoClear;
      if (!more) return;
      issued = performance.now();
      offFence = fenceOn(r);
      looks = 0;
      setTimeout(next, offFence ? POLL : 0);
    };
    setTimeout(next, 0);
  }

  function cancelOff() {
    offGen++;
    dropFence(offFence);
    offFence = null;
  }

  /**
   * The made sheet drawn at full density into the dye, a band of rows at a
   * time between frames, while the composite shows the rough one. A band
   * is drawn once the last is done and sized from how long it took: a
   * software GL (which can take seconds a sheet) gets thin bands, so the
   * GPU is never held long for the page's other canvases; a real GPU
   * doubles them each time and is done in a few. When the last is drawn
   * the dye is shown.
   */
  function startFinish(ready: Ready, roughDrawn = false) {
    if (!built) return;
    // The rough sheet, whole and at once, shows until the bands are done
    // (the warm-up may have drawn it already).
    if (!roughDrawn) drawPattern(ready, doneOf(ready), 0, "rough");
    rough = true;
    finishing = ready;
    finishRow = 0;
    bandRows = firstBand(built.dyeSize.x);
    runOff(finishStep);
  }

  function stopFinish() {
    if (finishing) cancelOff();
    finishing = null;
    finishRow = 0;
  }

  function finishStep(took: number, first: boolean): boolean {
    const b = built;
    const ready = finishing;
    if (!b || !ready) return false;
    const h = b.dyeSize.y;
    bandRows = nextBand(bandRows, took, first, h);
    if (finishRow >= h) {
      swap(b.dye);
      rough = false;
      finishing = null;
      finishRow = 0;
      kick();
      return false;
    }
    const rows = Math.min(bandRows, h - finishRow);
    drawPattern(ready, doneOf(ready), 0, "band", finishRow, rows);
    finishRow += rows;
    return true;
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
    const d = b.advectDye.uniforms;
    setU(d, "uDt", dt);
    setTex(d, "uVelocity", b.velocity.read);
    setTex(d, "uSource", b.dye.read);
    run(b.advectDye, b.dye.write);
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

  /** The warm-up (see `warmStep`): started from the first frame. */
  function warmUp(b: NonNullable<typeof built>, renderer: Painter) {
    if (warmStep === 0) {
      warmStep = 1;
      const go = () => {
        if (built !== b || warmStep !== 1) return;
        warmStep = 2;
        runOff(() => warmStepOff(b));
      };
      const compiling = renderer.compileAsync?.(b.warmScene, eye);
      if (compiling) compiling.then(go, go);
      else go();
    }
    // The clock sleeps meanwhile; the last step kicks it.
    settle(false);
  }

  function warmStepOff(b: NonNullable<typeof built>): boolean {
    if (built !== b) return false;
    if (warmStep === WARM_DONE - 1) {
      warmStep = WARM_DONE;
      b.display.visible = true;
      document.documentElement.dataset.ebBath = "";
      kick();
      return false;
    }
    const to = b.making;
    to.scissor.set(0, 0, 1, 1);
    to.scissorTest = true;
    if (warmStep === 4) {
      to.scissorTest = false;
      const index = wanted();
      const ready = readyOf(index);
      if (ready) {
        drawPattern(ready, ready.count, 0, "rough");
        primed = index;
      }
      warmStep++;
      return true;
    }
    if (warmStep === 2) run(b.pattern, to);
    else
      for (const m of [
        b.composite,
        b.splat,
        b.advect,
        b.advectDye,
        b.divergenceM,
        b.jacobi,
        b.gradient,
        b.drop,
      ])
        run(m, to);
    to.scissorTest = false;
    warmStep++;
    return true;
  }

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
      if (built) resize(width, height, tier);
      else build(width, height, tier);
      redraw = true;
      if (built) {
        for (const m of [
          built.splat,
          built.advect,
          built.advectDye,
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
    owner = renderer;
    if (warmStep < WARM_DONE) {
      warmUp(b, renderer);
      return;
    }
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
    const taken = takeRequest();
    if (taken === "again" || (taken !== null && taken !== "pull")) {
      if (pullQueued) {
        pullQueued = false;
        setRecipe({ waiting: false });
      }
    }
    if (taken === "pull" && phase !== "idle" && !emptied && !pulling) {
      // Asked while the sheet is still being made: the making is finished
      // at once and the pull follows, so a press is never lost.
      pullQueued = true;
      hurry = true;
      setRecipe({ waiting: true });
    }
    const asked =
      taken === null && pullQueued && phase === "idle" ? "pull" : taken;
    if (asked === "pull" && phase === "idle" && pullQueued) {
      pullQueued = false;
      setRecipe({ waiting: false });
    }
    if (asked === "again") {
      emptied = false;
      pulling = false;
      setRecipe({ taken: false, empty: false });
    }
    if (asked === "pull" && phase === "idle" && !emptied && inBath >= 0) {
      // The reader's sheet: copied flat as it lies, then the paper is laid
      // on and lifted, and the size is left clean.
      captureWanted = true;
      pulling = true;
      next = inBath;
      phase = "lay";
      phaseT = 0;
      pace = 1;
    }
    if (chosen !== next || asked === "again") {
      emptied = false;
      pulling = false;
      next = chosen;
      const first = inBath === -1 && phase === "idle" && asked !== "again";
      const firstReady = first ? readyOf(chosen) : null;
      if (firstReady) {
        // First sight: the sheet lies on the bath made, as the poster drew
        // it, so the bath is never an empty tray while a slow device makes
        // it again; it is drawn full at once (rough until the bands are
        // done) and is the reader's to work. Another sheet is laid, lifted
        // and made in front of them.
        inBath = chosen;
        const lim = limitFor(chosen, firstReady);
        madeTo = lim;
        makingDone = lim;
        redraw = false;
        startFinish(firstReady, primed === chosen && lim >= firstReady.count);
      } else {
        if (first) {
          inBath = chosen;
          redraw = true;
        }
        phase = "lay";
        phaseT = 0;
        if (asked === "again") pace = 1;
      }
      primed = -1;
    }
    followRecipe();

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
      // The making is drawn from its timeline, not simulated, so it keeps
      // the wall's time: a slow device sees fewer frames of it, not a
      // longer making (the scene's clock gives at most a 30th a frame).
      const now = performance.now();
      const wall = wallAt > 0 ? Math.min(0.25, (now - wallAt) / 1000) : dt;
      wallAt = now;
      const step = Math.max(dt, wall);
      phaseT += step * (phase === "make" ? pace : Math.max(1, pace * 0.6));
      if (hurried) phaseT = Infinity;
    } else wallAt = 0;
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
        madeTo = 0;
        makingDone = 0;
        clean = true;
        rough = false;
        stopFinish();
        drawPattern(null, 0, 0, "whole");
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
        lay = 0;
        peel = 0;
        if (pulling) {
          // Lifted with the pattern: the size is clean until thrown again.
          pulling = false;
          emptied = true;
          phase = "idle";
          phaseT = 0;
          setRecipe({ empty: true });
        } else {
          phase = "make";
          phaseT = hurried ? Infinity : 0;
        }
      }
    }
    if (phase === "make") {
      const ready = readyOf(inBath);
      if (!ready) {
        phase = "idle";
        rough = false;
        clean = true;
        drawPattern(null, 0, 0, "whole");
        clean = false;
      } else {
        // Held at the recipe's step, if the page reads one.
        const lim = limitFor(inBath, ready);
        const end = timeAt(ready, lim);
        progress(ready, Math.min(phaseT, end), at);
        makingDone = at.done;
        if (at.done < lim && phaseT < end) {
          rough = true;
          drawPattern(ready, at.done, at.partial, "rough");
        } else {
          // Made: shown rough at once, then drawn full a band a frame.
          phase = "idle";
          pace = 1;
          madeTo = lim;
          makingDone = lim;
          startFinish(ready);
        }
      }
      redraw = false;
    } else if (redraw && (phase === "idle" || phase === "lay")) {
      const ready = readyOf(inBath);
      if (!ready) {
        rough = false;
        stopFinish();
        clean = true;
        drawPattern(null, 0, 0, "whole");
        clean = false;
      } else if (phase === "idle") startFinish(ready);
      else {
        // Under a sheet being laid, the rough one is enough: it is lifted.
        stopFinish();
        rough = true;
        drawPattern(ready, doneOf(ready), 0, "rough");
      }
      redraw = false;
    }
    // A new sheet is being laid: the rough one stays on view under it.
    if (finishing && phase !== "idle") stopFinish();

    // The hand in the bath (only once the sheet is made and lying still).
    const working = phase === "idle" && live && !finishing;
    if (stylus.stroke) {
      if (working && stylus.comb) setRecipe({ taken: true });
      if (working) worked = true;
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
      if (working) {
        startDrop(stylus.dx, stylus.dy);
        setRecipe({ taken: true });
        worked = true;
      }
      stylus.drop = false;
    }
    if (working && (asked === "drop" || asked === "comb" || asked === "line")) {
      setRecipe({ taken: true });
      worked = true;
    }
    if (working && asked === "drop") {
      // The keyboard's drops fall along a golden walk over the bath.
      const k = inkTurn + 1;
      startDrop(
        0.18 + ((k * 0.618034) % 1) * 0.64,
        0.22 + ((k * 0.381966) % 1) * 0.56
      );
    }
    if (working && (asked === "comb" || asked === "line")) {
      combT = 0;
      combX = 0.04;
      combTines = asked === "comb" ? 9 : 1;
      // The keyboard's stylus lines fall along a golden walk down the bath.
      lineTurn += asked === "line" ? 1 : 0;
      combY = asked === "comb" ? 0.5 : 0.2 + ((lineTurn * 0.618034) % 1) * 0.6;
    }
    if (combT >= 0) {
      if (!working) combT = -1;
      else {
        combT = Math.min(COMB_TIME, combT + dt);
        const x = 0.04 + (combT / COMB_TIME) * 0.92;
        // Nine tines (or the stylus's one) across the bath, left to right.
        const u = b.splat.uniforms;
        setU(u, "uGap", 1 / 9);
        stroke(combX, combY, x, combY, combTines, dt);
        setU(u, "uGap", 0.045);
        combX = x;
        if (combT >= COMB_TIME) combT = -1;
      }
    }
    spread(hurried ? SPREAD : dt);

    energy *= Math.exp(-dt * DAMP);
    const flowing = energy > STILL;
    if (flowing && !finishing) flow(dt, tier);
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

    const moving =
      phase !== "idle" || flowing || dropT >= 0 || combT >= 0 || pullQueued;
    // The reader's work, kept as it lies once the bath stills; any sheet
    // laid over it takes it away.
    if (phase !== "idle") {
      worked = false;
      if (keptNow()) setKept(null);
    } else if (worked && !finishing) {
      // Kept as the bath stills, and every half second while the reader
      // works it, so a bath stepped down mid-stroke still has their work.
      keptAt += dt;
      if (!moving || keptAt > 0.5) {
        keepWanted = true;
        keptAt = 0;
        if (!moving) worked = false;
      }
    }
    settle(moving);
  }

  const keptRoom = new Color();
  const keptWindow = new Color();
  const kept = { height: 0, meniscus: 0, lay: 0, peel: 0 };

  /**
   * The composite drawn flat for the reader's pull: no slope, no meniscus,
   * no window, no paper over it and white light, so a copy of the canvas
   * is the sheet as it would dry. `false` puts the bath's light back.
   */
  function flat(on: boolean) {
    if (!built) return;
    const u = built.composite.uniforms;
    const get = (name: string) => {
      const v: unknown = u[name]?.value;
      return typeof v === "number" ? v : 0;
    };
    if (on) {
      kept.height = get("uHeight");
      kept.meniscus = get("uMeniscus");
      kept.lay = get("uLay");
      kept.peel = get("uPeel");
      keptRoom.copy(room);
      keptWindow.copy(windowTint);
      setU(u, "uHeight", 0);
      setU(u, "uMeniscus", 0);
      setU(u, "uLay", 0);
      setU(u, "uPeel", 0);
      room.setRGB(1, 1, 1);
      windowTint.setRGB(0, 0, 0);
      const st: unknown = u.uStylus?.value;
      if (st instanceof Vector3) st.z = 0;
    } else {
      setU(u, "uHeight", kept.height);
      setU(u, "uMeniscus", kept.meniscus);
      setU(u, "uLay", kept.lay);
      setU(u, "uPeel", kept.peel);
      room.copy(keptRoom);
      windowTint.copy(keptWindow);
    }
  }

  /** Whether this frame should be kept as the reader's work (asked once). */
  function takeKeep(): { index: number } | null {
    const wanted = keepWanted && built !== null && inBath >= 0;
    keepWanted = false;
    return wanted ? { index: inBath } : null;
  }

  /** Whether this frame should be copied as the reader's pull (asked once). */
  function takeCapture(): boolean {
    const wanted = captureWanted && built !== null;
    captureWanted = false;
    return wanted;
  }

  return {
    root,
    attach,
    detach,
    frame: tick,
    flat,
    takeCapture,
    takeKeep,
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
      finishing: finishing !== null,
      madeTo,
      emptied,
      pulling,
      pullQueued,
      warm: warmStep >= WARM_DONE,
      dye: built ? [built.dyeSize.x, built.dyeSize.y] : null,
      flow: built ? [built.flowSize.x, built.flowSize.y] : null,
    }),
    dispose: detach,
  };
}

export type BathWorld = ReturnType<typeof createBathWorld>;

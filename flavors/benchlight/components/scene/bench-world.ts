import { bent, bentWhole, onBend } from "@/flavors/benchlight/lib/neon/bend";
import { decodeBoard, signItem } from "@/flavors/benchlight/lib/neon/board";
import { onPageHover, pageHover } from "@/flavors/benchlight/lib/neon/hover";
import {
  COOL,
  coolAt,
  glowAt,
  type Glow,
} from "@/flavors/benchlight/lib/neon/ignite";
import {
  drawGlow,
  drawPattern,
  type Sheet,
} from "@/flavors/benchlight/lib/neon/pattern";
import {
  isLit,
  isNight,
  onPower,
  power,
  type Power,
} from "@/flavors/benchlight/lib/neon/power";
import { signFor, type Sign } from "@/flavors/benchlight/lib/neon/sign";
import { FACE, tubeMesh } from "@/flavors/benchlight/lib/neon/tube";
import {
  fovOf,
  paperOf,
  viewOf,
  WALK,
} from "@/flavors/benchlight/lib/neon/view";
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  LinearFilter,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Camera,
  type IUniform,
  type WebGLRenderer,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import {
  BENCH_FRAGMENT,
  BENCH_VERTEX,
  TUBE_FRAGMENT,
  TUBE_VERTEX,
} from "./bench-shaders";
import { lamp, orbit } from "./pointer";

/** Radial segments of the tube per tier. */
const RADIAL: Record<1 | 2, number> = { 1: 10, 2: 14 };
/** The paper's widest, in canvas pixels, per tier. */
const PAPER_MAX: Record<1 | 2, number> = { 1: 1536, 2: 2048 };
const GLOW_WIDTH = 384;
/**
 * The narrowest stage, CSS pixels, on which the job written on the pattern
 * is large enough to read; the drawn bench hides it below the same width.
 */
export const JOB_MIN_WIDTH = 896;
/** A stage narrower than this (CSS px) draws the blockout light. */
export const PAINT_MIN_WIDTH = 640;
/** How fast the burner's front follows the reader's feed, per second. */
const BEND_EASE = 9;
/** The phones' layout, where the bench opens on the page's phone sign. */
const NARROW = "screen and (max-width: 47.999rem)";
/** How quickly the hand lamp comes and goes, per second. */
const LAMP_EASE = 7;
/** How quickly the eye follows a walk round the bench, and comes home, per second. */
const ORBIT_EASE = 8;
/** Milliseconds between looks at a fence. */
const POLL = 16;
/** A swash's tube strikes this long after the legend's. */
const SWASH_LAG = 0.14;

/** What the world needs of the renderer (a WebGLRenderer). */
export type Painter = Pick<
  WebGLRenderer,
  "getRenderTarget" | "render" | "setRenderTarget"
> &
  Partial<Pick<WebGLRenderer, "compileAsync" | "initTexture">> & {
    /** Its context: only asked whether it was lost, and for fences. */
    getContext?: () => Pick<WebGLRenderingContext, "isContextLost">;
  };

/** A fence after some GPU work; null where the GL has none (done at once). */
type Fence = { gl: WebGL2RenderingContext; sync: WebGLSync } | null;

function fenceOn(r: Painter): Fence {
  const gl = r.getContext?.();
  if (
    typeof WebGL2RenderingContext === "undefined" ||
    !(gl instanceof WebGL2RenderingContext) ||
    gl.isContextLost()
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

function lost(r: Painter) {
  const gl = r.getContext?.();
  return Boolean(gl?.isContextLost());
}

type Uniforms = Record<string, IUniform>;

/** A 2D canvas, never attached to the page; null without a DOM. */
function canvas2d(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  return ctx ? { canvas, ctx } : null;
}

/** Sets a texture's image to a canvas (typed for either kind). */
function textureOf(source: HTMLCanvasElement | null, colour: boolean) {
  const t = new CanvasTexture(source ?? undefined);
  t.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  t.generateMipmaps = false;
  t.minFilter = LinearFilter;
  t.magFilter = LinearFilter;
  return t;
}

/** What the bench is doing with the light. */
type Phase = "cold" | "striking" | "lit" | "cooling";

/**
 * The bending bench as plain three.js under the shared R3F root: the
 * steel, the paper pattern on it, and the page's sign bent in glass and
 * standing on its supports over the pattern. The sign is lit by night (or
 * when the page points at it, or the switch is thrown) with the strike a
 * real tube makes; its glow lights the paper, and a hand lamp follows the
 * pointer. When nothing changes the world says so and the clock sleeps.
 * `attach` subscribes; `detach` unsubscribes and frees every geometry,
 * material and texture, so a later `attach` starts clean.
 */
export function createBenchWorld() {
  const root = new Group();
  root.visible = false;
  const plane = new PlaneGeometry(1, 1);

  let built: {
    bench: ShaderMaterial;
    tube: ShaderMaterial;
    benchMesh: Mesh;
    tubeMesh: Mesh;
    paper: ReturnType<typeof textureOf>;
    glow: ReturnType<typeof textureOf>;
    /** The same meshes once more, to compile and draw once before showing. */
    warmScene: Scene;
    warmTarget: WebGLRenderTarget;
  } | null = null;

  const paperCanvas = { current: canvas2d() };
  const glowCanvas = { current: canvas2d() };

  let attached = false;
  let boardKey = "";
  let board = decodeBoard(null);
  let hovered = -1;
  let switched: Power = "auto";
  let night = false;
  const signs = new Map<number, Sign>();
  let offStore = () => {};
  let offTheme = () => {};
  let offHover = () => {};
  let offPower = () => {};
  let offBend = () => {};
  let offNarrow = () => {};
  let narrow = false;
  /** The burner's front as shown (eased) and the sign's extent along x. */
  let bendShown = 1;
  let bendX0 = -1e4;
  let bendX1 = 1e4;

  /** The sign on the bench (its board index), its geometry and sheet. */
  let shown = -1;
  let geometry: BufferGeometry | null = null;
  let sheet: Sheet = { x0: -1, y0: -1, x1: 1, y1: 1 };
  /** The sign and frame the paper and camera were last fitted to. */
  let fitted = "";
  /** The eye the camera was fitted to, and the walk round it now (radians). */
  let fitView: ReturnType<typeof viewOf> | null = null;
  let yawShown = 0;
  let pitchShown = 0;
  /** True while the camera stands off its fitted eye, or must come home. */
  let walked = false;
  let phase: Phase = "cold";
  let phaseT = 0;
  let coolFromA = 0;
  let coolFromB = 0;
  let levelA = 0;
  let levelB = 0;
  let hueA = 0;
  let hueB = 0;
  const glowA: Glow = { level: 0, colour: 0, done: true };
  const glowB: Glow = { level: 0, colour: 0, done: true };
  let hurry = false;
  /**
   * The next sign shown is laid on the bench as the poster drew it: lit
   * already if it should be, not struck again (a new page, or the bench
   * first shown).
   */
  let laid = true;
  let lampW = 0;
  const lampAt = new Vector2();
  const probe = new Vector3();

  /**
   * Before the bench first shows: 0, the meshes are built and the programs
   * handed to the driver (in parallel where it can); 1, waiting for that;
   * 2, the textures uploaded; 3, every mesh drawn once into one pixel (a
   * software GL compiles at the first draw); then done. Each step runs
   * between frames and the next waits on a fence, so the page never waits
   * on a compile. The poster shows meanwhile (`data-bn-bench` on the root
   * says the bench is drawn).
   */
  let warmStep = 0;
  const WARM_DONE = 4;
  let owner: Painter | null = null;
  let eye: Camera | null = null;
  let offGen = 0;
  let offFence: Fence = null;

  let frames = 0;
  let swaps = 0;
  let published: string | null = null;
  let publishedIndex = -2;
  let aspect = 1;
  let writeJob = true;
  let tierNow: 1 | 2 = 2;
  /** The tier the sign's mesh was built for. */
  let meshTier: 1 | 2 = 2;

  /* Colours, linear, set in place. */
  const lit0 = new Color();
  const lit1 = new Color();
  const core0 = new Color();
  const core1 = new Color();
  const cold0 = new Color();
  const cold1 = new Color();
  const lilac = new Color("#b98cff");
  const litA = new Color();
  const litB = new Color();
  const ambient = new Color();
  const steel = new Color();
  const roomC = new Color();
  const batten = new Color();
  const lampColour = new Color();
  const rim = new Color();
  const scratch = new Color();
  const paperTone = {
    paper: "#ebe6da",
    line: "#3b3a37",
    guide: "#9fb2c4",
    mono: "ui-monospace, Menlo, monospace",
  };

  function signOf(index: number): Sign | null {
    const cached = signs.get(index);
    if (cached) return cached;
    const source = board.sources[index];
    if (!source) return null;
    const sign = signFor(source, index);
    signs.set(index, sign);
    return sign;
  }

  function wanted(): number {
    if (hovered >= 0 && hovered < board.sources.length) return hovered;
    if (narrow && board.phone >= 0) return board.phone;
    if (board.focus >= 0) return board.focus;
    return board.sources.length > 0 ? 0 : -1;
  }

  function build() {
    const paper = textureOf(paperCanvas.current?.canvas ?? null, true);
    const glow = textureOf(glowCanvas.current?.canvas ?? null, false);
    const shared: Uniforms = {
      uPaper: { value: paper },
      uGlow: { value: glow },
      uSheet: { value: new Vector4(-1, -1, 1, 1) },
      uSteel: { value: steel },
      uAmbient: { value: ambient },
      uLitA: { value: litA },
      uLitB: { value: litB },
      uLamp: { value: new Vector4(0, 0, 2.5, 0) },
      uLampColour: { value: lampColour },
      uShadow: { value: 0.3 },
      uShadowShift: { value: new Vector2() },
      uBend: { value: new Vector3(-1e4, 1e4, 1e4) },
      uHalo: { value: 0 },
      uHaloZ: { value: FACE + 0.06 },
      uDay: { value: 0 },
    };
    const bench = new ShaderMaterial({
      uniforms: shared,
      vertexShader: BENCH_VERTEX,
      fragmentShader: BENCH_FRAGMENT,
    });
    const tube = new ShaderMaterial({
      uniforms: {
        ...shared,
        uLit0: { value: lit0 },
        uLit1: { value: lit1 },
        uCore0: { value: core0 },
        uCore1: { value: core1 },
        uCold0: { value: cold0 },
        uCold1: { value: cold1 },
        uLilac: { value: lilac },
        uLevel: { value: new Vector2() },
        uHue: { value: new Vector2() },
        uCoat: { value: new Vector2() },
        uRoom: { value: roomC },
        uBatten: { value: batten },
        uGain: { value: 1 },
        uPaint: { value: 1 },
        uRim: { value: rim },
      },
      vertexShader: TUBE_VERTEX,
      fragmentShader: TUBE_FRAGMENT,
    });
    const benchMesh = new Mesh(plane, bench);
    const tubeMeshObj = new Mesh(new BufferGeometry(), tube);
    for (const m of [benchMesh, tubeMeshObj]) {
      m.frustumCulled = false;
      root.add(m);
    }
    const warmScene = new Scene();
    const warmBench = new Mesh(plane, bench);
    warmBench.frustumCulled = false;
    warmScene.add(warmBench);
    built = {
      bench,
      tube,
      benchMesh,
      tubeMesh: tubeMeshObj,
      paper,
      glow,
      warmScene,
      warmTarget: new WebGLRenderTarget(1, 1, { depthBuffer: true }),
    };
  }

  function free() {
    cancelOff();
    if (!built) return;
    const b = built;
    b.bench.dispose();
    b.tube.dispose();
    b.paper.dispose();
    b.glow.dispose();
    b.warmTarget.dispose();
    for (const m of [b.benchMesh, b.tubeMesh]) m.removeFromParent();
    b.warmScene.clear();
    built = null;
    geometry?.dispose();
    geometry = null;
  }

  function setU(u: Uniforms, name: string, value: number) {
    const slot = u[name];
    if (slot) slot.value = value;
  }

  function v2(u: Uniforms, name: string, x: number, y: number) {
    const slot: unknown = u[name]?.value;
    if (slot instanceof Vector2) slot.set(x, y);
  }

  function v3(u: Uniforms, name: string, x: number, y: number, z: number) {
    const slot: unknown = u[name]?.value;
    if (slot instanceof Vector3) slot.set(x, y, z);
  }

  function v4(
    u: Uniforms,
    name: string,
    x: number,
    y: number,
    z: number,
    w: number
  ) {
    const slot: unknown = u[name]?.value;
    if (slot instanceof Vector4) slot.set(x, y, z, w);
  }

  /** The light of the room, by day or by night, from the page's tokens. */
  function colours() {
    night = isNight();
    paperTone.paper = tokenColor("--color-pattern", "#ebe6da");
    paperTone.line = tokenColor("--color-pattern-line", "#3b3a37");
    paperTone.guide = tokenColor("--color-pattern-guide", "#9fb2c4");
    const mono = getComputedStyle(document.documentElement)
      .getPropertyValue("--font-mono")
      .trim();
    if (mono) paperTone.mono = mono;
    steel.setStyle(tokenColor("--color-steel", "#8c9196"));
    if (night) {
      ambient.setRGB(0.016, 0.019, 0.026);
      roomC.setRGB(0.012, 0.014, 0.02);
      batten.setRGB(0.05, 0.06, 0.08);
      lampColour.setRGB(0.95, 0.7, 0.45);
      rim.setRGB(0.05, 0.056, 0.068);
    } else {
      ambient.setRGB(0.96, 0.95, 0.93);
      roomC.setRGB(0.55, 0.58, 0.62);
      batten.setRGB(2.4, 2.45, 2.5);
      lampColour.setRGB(0.42, 0.32, 0.2);
      rim.setRGB(0, 0, 0);
    }
    fitted = "";
    kick();
  }

  function readStore() {
    const next = sceneStore.getState().board ?? "";
    if (next === boardKey) return;
    boardKey = next;
    board = decodeBoard(next);
    signs.clear();
    // A new page: its sign is laid on the bench as the poster drew it.
    shown = -1;
    phase = "cold";
    levelA = levelB = 0;
    laid = true;
    fitted = "";
    bendShown = board.bend ? bent() : 1;
  }

  function attach() {
    if (attached) return;
    attached = true;
    offStore = sceneStore.subscribe((s, prev) => {
      if (s.board !== prev.board) {
        readStore();
        kick();
      }
      // A step down finishes any strike at once: no wall clock is read.
      if (s.tier > 0 && s.tier < prev.tier) {
        hurry = true;
        kick();
      }
    });
    offHover = onPageHover(() => {
      hovered = pageHover();
      kick();
    });
    offPower = onPower(() => {
      switched = power();
      kick();
    });
    offTheme = watchTheme(colours);
    offBend = onBend(kick);
    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia(NARROW)
        : null;
    narrow = mq?.matches ?? false;
    const onNarrow = () => {
      narrow = mq?.matches ?? false;
      kick();
    };
    mq?.addEventListener("change", onNarrow);
    offNarrow = () => mq?.removeEventListener("change", onNarrow);
    readStore();
    hovered = pageHover();
    switched = power();
    colours();
  }

  function detach() {
    if (!attached) return;
    attached = false;
    offStore();
    offTheme();
    offHover();
    offPower();
    offBend();
    offNarrow();
    offStore = offTheme = offHover = offPower = offBend = offNarrow = () => {};
    free();
    signs.clear();
    boardKey = "";
    board = decodeBoard(null);
    hovered = -1;
    shown = -1;
    phase = "cold";
    levelA = levelB = 0;
    fitted = "";
    hurry = false;
    laid = true;
    published = null;
    publishedIndex = -2;
    frames = 0;
    warmStep = 0;
    owner = null;
    eye = null;
    root.visible = false;
    delete document.documentElement.dataset.bnBench;
    settle(false);
  }

  /* ---- the sign on the bench ---- */

  function swapTo(index: number) {
    const b = built;
    if (!b) return;
    shown = index;
    swaps++;
    geometry?.dispose();
    geometry = null;
    const sign = signOf(index);
    const g = new BufferGeometry();
    if (sign) {
      meshTier = tierNow;
      const m = tubeMesh(sign, RADIAL[tierNow]);
      g.setAttribute("position", new BufferAttribute(m.positions, 3));
      g.setAttribute("normal", new BufferAttribute(m.normals, 3));
      g.setAttribute("aKind", new BufferAttribute(m.kind, 1));
      g.setAttribute("aFill", new BufferAttribute(m.fill, 1));
      g.setIndex(new BufferAttribute(m.indices, 1));
      const main = sign.fill;
      const swash = sign.units.find((u) => u.role === "swash")?.fill ?? main;
      lit0.setStyle(main.lit);
      lit1.setStyle(swash.lit);
      core0.setStyle(main.core);
      core1.setStyle(swash.core);
      cold0.setStyle(main.cold);
      cold1.setStyle(swash.cold);
      v2(b.tube.uniforms, "uCoat", main.coat ? 1 : 0, swash.coat ? 1 : 0);
      // The sign's extent along x, for the burner's sweep on a bending bench.
      let x0 = Infinity;
      let x1 = -Infinity;
      for (let i = 0; i < m.positions.length; i += 3) {
        const x = m.positions[i] ?? 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
      }
      bendX0 = x0 - 0.05;
      bendX1 = x1 + 0.05;
    }
    geometry = g;
    b.tubeMesh.geometry = g;
    fitted = "";
  }

  /** The paper, the light map and the camera, for the sign and the frame. */
  function fit(camera: Camera) {
    const b = built;
    const sign = signOf(shown);
    const key = `${shown}:${aspect.toFixed(2)}:${tierNow}:${paperTone.paper}:${writeJob}`;
    if (!b || key === fitted) return;
    fitted = key;
    if (!sign) {
      b.tubeMesh.visible = false;
      return;
    }
    b.tubeMesh.visible = true;
    // The eye is the sign's own (the drawn bench is projected through the
    // same one); the frame's shape changes only the lens. The paper covers
    // all the frame sees, and runs on past it.
    const view = viewOf(sign);
    fitView = view;
    walked = true;
    // A bench that walks lays paper for the whole walk: no edge of it
    // shows at either end. A bending bench never walks.
    sheet = paperOf(view, sign, aspect, board.bend ? undefined : WALK);
    const sw = sheet.x1 - sheet.x0;
    const sh = sheet.y1 - sheet.y0;
    v4(b.bench.uniforms, "uSheet", sheet.x0, sheet.y0, sheet.x1, sheet.y1);
    // A light from the far left of the room: the shadow falls down and right.
    v2(b.bench.uniforms, "uShadowShift", -0.1 / sw, 0.14 / sh);
    b.benchMesh.position.set(
      (sheet.x0 + sheet.x1) / 2,
      (sheet.y0 + sheet.y1) / 2,
      0
    );
    b.benchMesh.scale.set(sw * 4, sh * 4, 1);
    const paper = paperCanvas.current;
    if (paper) {
      const w = Math.min(PAPER_MAX[tierNow], 2048 * Math.min(1, sw / sh));
      const pw = Math.max(64, Math.round(w));
      const ph = Math.max(64, Math.round((w * sh) / sw));
      // A texture keeps the storage of its first upload: a new size is a
      // new texture on the GPU.
      if (paper.canvas.width !== pw || paper.canvas.height !== ph) {
        b.paper.dispose();
        paper.canvas.width = pw;
        paper.canvas.height = ph;
      }
      drawPattern(
        paper.ctx,
        sign,
        sheet,
        paper.canvas.width,
        paper.canvas.height,
        paperTone,
        writeJob
      );
      b.paper.needsUpdate = true;
    }
    const glow = glowCanvas.current;
    if (glow) {
      const gh = Math.max(16, Math.round((GLOW_WIDTH * sh) / sw));
      if (glow.canvas.width !== GLOW_WIDTH || glow.canvas.height !== gh) {
        b.glow.dispose();
        glow.canvas.width = GLOW_WIDTH;
        glow.canvas.height = gh;
      }
      drawGlow(glow.ctx, sign, sheet, glow.canvas.width, glow.canvas.height);
      b.glow.needsUpdate = true;
    }
    if (camera instanceof PerspectiveCamera) {
      camera.fov = fovOf(view, aspect);
      camera.position.set(view.eye.x, view.eye.y, view.eye.z);
      camera.up.set(0, 1, 0);
      camera.lookAt(view.target.x, view.target.y, view.target.z);
      camera.near = Math.max(0.05, view.distance * 0.2);
      camera.far = view.distance * 4 + 10;
      camera.updateProjectionMatrix();
    }
  }

  /* ---- work between frames ---- */

  function runOff(task: () => boolean) {
    cancelOff();
    const gen = offGen;
    const next = () => {
      if (gen !== offGen) return;
      if (!passed(offFence)) {
        setTimeout(next, POLL);
        return;
      }
      offFence = null;
      const r = owner;
      if (!r || !built || lost(r)) return;
      const before = r.getRenderTarget();
      const more = task();
      r.setRenderTarget(before);
      if (!more) return;
      offFence = fenceOn(r);
      setTimeout(next, offFence ? POLL : 0);
    };
    setTimeout(next, 0);
  }

  function cancelOff() {
    offGen++;
    dropFence(offFence);
    offFence = null;
  }

  function warmUp(camera: Camera, renderer: Painter) {
    const b = built;
    if (!b) return;
    if (warmStep === 0) {
      warmStep = 1;
      const index = wanted();
      if (index !== shown) swapTo(index);
      fit(camera);
      const tubeWarm = new Mesh(b.tubeMesh.geometry, b.tube);
      tubeWarm.frustumCulled = false;
      b.warmScene.add(tubeWarm);
      const go = () => {
        if (built !== b || warmStep !== 1) return;
        warmStep = 2;
        runOff(() => warmStepOff(b));
      };
      const compiling = renderer.compileAsync?.(b.warmScene, camera);
      if (compiling) compiling.then(go, go);
      else go();
    }
    // The clock sleeps meanwhile; the last step kicks it.
    settle(false);
  }

  function warmStepOff(b: NonNullable<typeof built>): boolean {
    const r = owner;
    if (built !== b || !r) return false;
    if (warmStep === 2) {
      r.initTexture?.(b.paper);
      r.initTexture?.(b.glow);
      warmStep = 3;
      return true;
    }
    if (warmStep === 3) {
      const camera = eye;
      if (camera) {
        r.setRenderTarget(b.warmTarget);
        r.render(b.warmScene, camera);
      }
      warmStep = WARM_DONE;
      return true;
    }
    root.visible = true;
    b.warmScene.clear();
    document.documentElement.dataset.bnBench = "";
    kick();
    return false;
  }

  /* ---- each frame ---- */

  function strike(t: number, sign: Sign | null) {
    const main = sign?.fill.warm ?? "neon";
    const swash =
      sign?.units.find((u) => u.role === "swash")?.fill.warm ?? main;
    glowAt(t, main, shown, glowA);
    glowAt(t - SWASH_LAG, swash, shown + 7, glowB);
    levelA = glowA.level;
    hueA = glowA.colour;
    levelB = glowB.level;
    hueB = glowB.colour;
    return glowA.done && glowB.done;
  }

  function tick(
    width: number,
    height: number,
    delta: number,
    renderer?: Painter,
    camera?: Camera,
    /** The stage's width in CSS pixels, when known. */
    cssWidth?: number
  ) {
    if (!attached || !width || !height || !renderer || !camera) return;
    writeJob = cssWidth === undefined || cssWidth >= JOB_MIN_WIDTH;
    if (lost(renderer)) return;
    frames++;
    tierNow = sceneStore.getState().tier === 2 ? 2 : 1;
    aspect = width / height;
    owner = renderer;
    eye = camera;
    if (!built) build();
    const b = built;
    if (!b) return;
    if (warmStep < WARM_DONE || !root.visible) {
      warmUp(camera, renderer);
      return;
    }

    // A step down (or back up) rebuilds the glass with the tier's sides.
    if (shown >= 0 && meshTier !== tierNow) swapTo(shown);

    const dt = Math.min(delta, 1 / 20);
    const hurried = hurry || !motionOn();
    hurry = false;

    const want = wanted();
    if (want !== publishedIndex) {
      published = want >= 0 ? signItem(want) : null;
      publishedIndex = want;
      sceneStore.setState({ active: published });
    } else if (sceneStore.getState().active !== published) {
      sceneStore.setState({ active: published });
    }
    const pointed = hovered >= 0 && hovered === want;
    // On a bending bench only a whole sign can be lit.
    const bendTarget = board.bend ? bent() : 1;
    const litWanted =
      want >= 0 &&
      isLit(switched, pointed, night) &&
      (!board.bend || bentWhole(bendTarget));

    // Another sign: the one lit dies first, then the glass is changed.
    if (want !== shown) {
      if (phase === "lit" || phase === "striking") {
        phase = "cooling";
        phaseT = 0;
        coolFromA = levelA;
        coolFromB = levelB;
      }
      if (phase === "cold" || hurried) {
        swapTo(want);
        phase = "cold";
        levelA = levelB = 0;
      }
    }
    if (laid && want === shown) {
      laid = false;
      if (litWanted && phase === "cold") phase = "lit";
    }
    if (want === shown) {
      if (litWanted && (phase === "cold" || phase === "cooling")) {
        phase = "striking";
        phaseT = 0;
      } else if (!litWanted && (phase === "striking" || phase === "lit")) {
        phase = "cooling";
        phaseT = 0;
        coolFromA = levelA;
        coolFromB = levelB;
      }
    }
    const sign = signOf(shown);
    if (phase === "striking") {
      phaseT = hurried ? Infinity : phaseT + dt;
      if (strike(phaseT, sign)) phase = "lit";
    } else if (phase === "cooling") {
      phaseT = hurried ? Infinity : phaseT + dt;
      levelA = coolAt(phaseT, coolFromA);
      levelB = coolAt(phaseT, coolFromB);
      if (phaseT >= COOL) {
        phase = "cold";
        levelA = levelB = 0;
        if (want !== shown) {
          swapTo(want);
          if (litWanted) {
            phase = "striking";
            phaseT = 0;
          }
        }
      }
    } else if (phase === "lit") {
      levelA = levelB = 1;
      hueA = hueB = 1;
    } else {
      levelA = levelB = 0;
      hueA = hueB = 0;
    }

    fit(camera);
    // The walk round the bench: never on a bending bench, whose drag feeds
    // the glass. The eye turns about the bench's normal through the sign's
    // centre and leans in or out, and comes home when the hand lets go.
    const walkTo = board.bend || !motionOn() ? 0 : 1;
    const ko = hurried ? 1 : 1 - Math.exp(-dt * ORBIT_EASE);
    yawShown += (orbit.yaw * walkTo - yawShown) * ko;
    pitchShown += (orbit.pitch * walkTo - pitchShown) * ko;
    if (Math.abs(orbit.yaw * walkTo - yawShown) < 5e-4)
      yawShown = orbit.yaw * walkTo;
    if (Math.abs(orbit.pitch * walkTo - pitchShown) < 5e-4)
      pitchShown = orbit.pitch * walkTo;
    if (
      fitView &&
      camera instanceof PerspectiveCamera &&
      (walked || yawShown !== 0 || pitchShown !== 0)
    ) {
      walked = yawShown !== 0 || pitchShown !== 0;
      const { eye, target } = fitView;
      const ox = eye.x - target.x;
      const oy = eye.y - target.y;
      const oz = eye.z - target.z;
      // Lean: tip the eye's horizontal reach toward or away from the normal.
      const reach = Math.hypot(ox, oy);
      const lean = Math.atan2(reach, oz) + pitchShown;
      const len = Math.hypot(reach, oz);
      const hx = reach > 1e-6 ? ox / reach : 0;
      const hy = reach > 1e-6 ? oy / reach : -1;
      const r = Math.sin(lean) * len;
      const c = Math.cos(yawShown);
      const sn = Math.sin(yawShown);
      camera.position.set(
        target.x + (hx * c - hy * sn) * r,
        target.y + (hx * sn + hy * c) * r,
        target.z + Math.cos(lean) * len
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(target.x, target.y, target.z);
    }

    // The hand lamp, eased in and out where the pointer is over the bench.
    const lampTarget = lamp.inside && motionOn() ? 1 : 0;
    const k = hurried ? 1 : 1 - Math.exp(-dt * LAMP_EASE);
    lampW += (lampTarget - lampW) * k;
    if (Math.abs(lampTarget - lampW) < 0.002) lampW = lampTarget;
    if (lamp.inside) {
      probe.set(lamp.x, lamp.y, 0.5).unproject(camera);
      probe.sub(camera.position);
      const t = probe.z < -1e-4 ? -camera.position.z / probe.z : 0;
      lampAt.set(
        camera.position.x + probe.x * t,
        camera.position.y + probe.y * t
      );
    }

    // The colours of the light now.
    scratch.copy(lilac).lerp(lit0, hueA);
    litA.copy(scratch).multiplyScalar(levelA);
    scratch.copy(lilac).lerp(lit1, hueB);
    litB.copy(scratch).multiplyScalar(levelB);
    const u = b.tube.uniforms;
    v2(u, "uLevel", levelA, levelB);
    v2(u, "uHue", hueA, hueB);
    v4(
      b.bench.uniforms,
      "uLamp",
      lampAt.x,
      lampAt.y,
      night ? 2.2 : 3.2,
      lampW * (night ? 0.75 : 0.35)
    );
    setU(b.bench.uniforms, "uShadow", night ? 0.1 : 0.24);
    // The halo, drawn by the bench and the glass themselves, while lit.
    setU(
      b.bench.uniforms,
      "uHalo",
      levelA + levelB > 0.001 ? (night ? 0.6 : 0.45) : 0
    );
    setU(u, "uGain", night ? 1 : 0.8);
    setU(u, "uDay", night ? 0 : 1);
    setU(
      u,
      "uPaint",
      cssWidth === undefined || cssWidth >= PAINT_MIN_WIDTH ? 1 : 0.3
    );
    // The burner's front, eased toward the reader's feed.
    const kb = hurried ? 1 : 1 - Math.exp(-dt * BEND_EASE);
    bendShown += (bendTarget - bendShown) * kb;
    if (Math.abs(bendTarget - bendShown) < 0.001) bendShown = bendTarget;
    v3(
      b.bench.uniforms,
      "uBend",
      bendX0,
      bendX1,
      board.bend ? bendX0 + (bendX1 - bendX0) * bendShown : 1e4
    );

    const moving =
      phase === "striking" ||
      phase === "cooling" ||
      want !== shown ||
      lampW !== lampTarget ||
      yawShown !== orbit.yaw * walkTo ||
      pitchShown !== orbit.pitch * walkTo ||
      bendShown !== bendTarget;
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
      warm: warmStep >= WARM_DONE && root.visible,
      phase,
      shown,
      levelA,
      levelB,
      lamp: lampW,
      bend: bendShown,
      frames,
      swaps,
      cached: signs.size,
      vertices: geometry?.getAttribute("position")?.count ?? 0,
    }),
    dispose: detach,
  };
}

export type BenchWorld = ReturnType<typeof createBenchWorld>;

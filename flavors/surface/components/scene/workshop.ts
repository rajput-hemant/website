import {
  createBench,
  glRenderer,
} from "@/flavors/surface/components/scene/bench";
import type {
  BenchOptions,
  Instrument,
} from "@/flavors/surface/components/scene/bench";
import { expApproach, springStep } from "@/flavors/surface/lib/knob/spring";
import {
  DirectionalLight,
  Group,
  LatheGeometry,
  MeshStandardMaterial,
  OrthographicCamera,
  PMREMGenerator,
  Scene,
  Vector2,
} from "three";
import type { Texture, WebGLRenderer } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { tokenColor } from "@/lib/scene/colors";
import type { Tier } from "@/lib/scene/store";

// The renderer the bench draws with, so a part can be compiled on it before
// it mounts. `spare` is one made ahead of the bench's first mount; the bench
// takes it then, and makes its own after a context restore.
let current: WebGLRenderer | null = null;
let spare: WebGLRenderer | null = null;

function benchRenderer(tier: Tier): WebGLRenderer {
  const renderer = spare ?? glRenderer(tier);
  spare = null;
  current = renderer;
  return renderer;
}

/**
 * The workshop: what every instrument on the bench shares. One bench per
 * session (so one GL context and at most four live slots a page, the knob
 * included), one room light per renderer, and a stage whose world units are
 * CSS pixels, so a part is modelled at the size it shows.
 */
export const bench = createBench(benchRenderer);

/** The renderer a part will draw with, made now if the bench has none yet; null when there is no context. */
function rendererFor(tier: Tier): WebGLRenderer | null {
  try {
    const renderer = current ?? (spare ??= glRenderer(tier));
    return renderer.getContext().isContextLost() ? null : renderer;
  } catch {
    return null;
  }
}

/** Resolves in the browser's next idle period (Safari: soon), so each step is its own task. */
export function idle(): Promise<void> {
  return new Promise((resolve) => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => resolve(), { timeout: 600 });
    } else globalThis.setTimeout(resolve, 40);
  });
}

/** The rehearsal draw's size, in CSS px. */
const REHEARSAL = 96;

/** Most a shader compile may take before the part mounts anyway (a lost context never answers). */
const COMPILE_TIMEOUT_MS = 4000;
const compiled = new WeakMap<Instrument<WebGLRenderer>, WebGLRenderer>();

/**
 * Prepare `glyph` off the critical path, in separate idle tasks: the room
 * light first (a PMREM pass, once per renderer), then its shader programs,
 * compiled in parallel where the driver can (`compileAsync`, through
 * KHR_parallel_shader_compile). The first draw then only uploads buffers,
 * so mounting a part is never one long main-thread task. Safe to skip: a
 * part that was not warmed compiles on its first draw, as before.
 */
async function warm(glyph: Instrument<WebGLRenderer>, tier: Tier) {
  if (tier === 0) return;
  let renderer = rendererFor(tier);
  if (!renderer || compiled.get(glyph) === renderer) return;
  if (!rooms.has(renderer)) {
    await idle();
    renderer = rendererFor(tier);
    if (!renderer) return;
    room(renderer);
  }
  await idle();
  renderer = rendererFor(tier);
  if (!renderer) return;
  glyph.setup?.(renderer);
  glyph.paint?.();
  let timer = 0;
  await Promise.race([
    renderer.compileAsync(glyph.scene, glyph.camera).catch(() => {}),
    new Promise<void>((resolve) => {
      timer = window.setTimeout(resolve, COMPILE_TIMEOUT_MS);
    }),
  ]);
  window.clearTimeout(timer);
  await rehearse(renderer, glyph);
  compiled.set(glyph, renderer);
  await idle();
}

/**
 * Draw `glyph` once, small and off screen, and wait for the GPU to finish
 * without blocking: drivers (and software GL) finish compiling a program on
 * its first draw, and the bench copies each frame out with `drawImage`,
 * which waits for the GPU. Rehearsed, the real first draw copies out a
 * finished pipeline instead of stalling the main thread on it.
 */
async function rehearse(
  renderer: WebGLRenderer,
  glyph: Instrument<WebGLRenderer>
) {
  const gl = renderer.getContext();
  if (
    typeof WebGL2RenderingContext === "undefined" ||
    !(gl instanceof WebGL2RenderingContext) ||
    gl.isContextLost()
  ) {
    return;
  }
  // A fresh bench canvas can be 1px square, and a draw into 1px leaves the
  // driver's real work for later; rehearse on at least the rehearsal size.
  const canvas = renderer.domElement;
  const dpr = renderer.getPixelRatio();
  const need = REHEARSAL * dpr;
  if (canvas.width < need || canvas.height < need) {
    renderer.setSize(
      Math.max(canvas.width, need) / dpr,
      Math.max(canvas.height, need) / dpr,
      false
    );
  }
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, REHEARSAL, REHEARSAL);
  renderer.render(glyph.scene, glyph.camera);
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!sync) return;
  gl.flush();
  const until = performance.now() + COMPILE_TIMEOUT_MS;
  while (
    !gl.isContextLost() &&
    gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED &&
    performance.now() < until
  ) {
    await new Promise((resolve) => window.setTimeout(resolve, 16));
  }
  gl.deleteSync(sync);
}

/**
 * Attach `glyph` to `host` once it is warmed (see `warm`). Returns at once:
 * `ready` settles when it is drawn (or refused, which runs `onLost`), and
 * `detach` works before that too.
 */
export function attachWarm(
  host: HTMLElement,
  glyph: Instrument<WebGLRenderer>,
  options: BenchOptions,
  before?: () => void
): { ready: Promise<void>; detach: () => void } {
  let gone = false;
  let detach: (() => void) | null = null;
  const ready = warm(glyph, options.tier)
    .catch(() => {})
    .then(() => {
      if (gone) return;
      before?.();
      detach = bench.attach(host, glyph, options);
    })
    // A refusal queues `onLost` as a microtask; let it run before `ready` settles.
    .then(() => Promise.resolve());
  return {
    ready,
    detach: () => {
      gone = true;
      detach?.();
      detach = null;
    },
  };
}

export const still = () => document.documentElement.dataset.motion !== "on";
export const black = () => document.documentElement.dataset.theme === "dark";

const rooms = new WeakMap<WebGLRenderer, Texture>();

/** The studio light every instrument reflects, made once per renderer (a restore makes it again). */
export function room(renderer: WebGLRenderer): Texture {
  let texture = rooms.get(renderer);
  if (!texture) {
    const pmrem = new PMREMGenerator(renderer);
    // 128px faces: the parts are small, and a quarter of the default's
    // pixels keeps the one-off PMREM pass short on slow GPUs.
    texture = pmrem.fromScene(new RoomEnvironment(), 0.04, 0.1, 100, {
      size: 128,
    }).texture;
    pmrem.dispose();
    rooms.set(renderer, texture);
  }
  return texture;
}

export type Stage = {
  scene: Scene;
  camera: OrthographicCamera;
  /** The part: one group, so an inspector can turn or zoom it later. */
  root: Group;
  /** The slot's CSS size, kept current by `mount`. */
  size: { w: number; h: number };
};

/** A scene looking straight at the faceplate: x right, y up, z out of the panel, 1 unit = 1 CSS px. */
export function createStage(): Stage {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  camera.position.z = 1000;
  const sun = new DirectionalLight(0xffffff, 1.4);
  sun.position.set(-3, 4, 6);
  scene.add(sun);
  const root = new Group();
  scene.add(root);
  return { scene, camera, root, size: { w: 0, h: 0 } };
}

export type Finish =
  "anodised" | "chrome" | "bakelite" | "paper" | "aluminium" | "ink";

/** Theme a material as one of the faceplate's finishes. */
export function finish(material: MeshStandardMaterial, kind: Finish) {
  const k = black();
  const set = (
    color: number | string,
    metalness: number,
    roughness: number
  ) => {
    material.color.set(color);
    material.metalness = metalness;
    material.roughness = roughness;
  };
  switch (kind) {
    case "anodised":
      return set(k ? 0x1c1c1b : 0x8e8b85, k ? 0.55 : 0.9, 0.5);
    case "chrome":
      return set(k ? 0x77756f : 0xc9c6bf, 1, k ? 0.3 : 0.25);
    case "bakelite":
      return set(k ? 0x0d0d0c : 0x1d1d1b, 0, 0.4);
    case "paper":
      return set(k ? 0xcfcabd : 0xf1eee6, 0, 0.95);
    case "aluminium":
      // The rating plate is always light, like the printed one.
      return set(0xd6d4cf, 1, 0.35);
    case "ink":
      return set(tokenColor("--color-ink"), 0, 0.6);
  }
}

/** The stage's light level for the current theme. */
export function paintStage(stage: Stage) {
  stage.scene.environmentIntensity = black() ? 0.7 : 0.55;
}

/**
 * A body turned on a lathe, about z. `profile` is [radius, height] pairs
 * drawn like a section: from the axis (or the bore) across the top and down
 * the outside. The faces point out (three.js wants the reverse order).
 */
export function turned(
  profile: readonly (readonly [number, number])[],
  segments = 32
): LatheGeometry {
  const geometry = new LatheGeometry(
    profile.map(([r, z]) => new Vector2(r, z)).toReversed(),
    segments
  );
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

export type Sprung = { x: number; v: number };

/** Step a detent spring (slight overshoot) toward `goal`; whether it still moves. */
export function spring(s: Sprung, goal: number, dt: number): boolean {
  if (still()) {
    s.x = goal;
    s.v = 0;
    return false;
  }
  const next = springStep(s.x, s.v, goal, dt);
  s.x = next.x;
  s.v = next.v;
  return next.moving;
}

/** Ease `s.x` toward `goal` at `rate` per second (no overshoot); whether it still moves. */
export function ease(
  s: { x: number },
  goal: number,
  rate: number,
  dt: number
): boolean {
  s.x = expApproach(s.x, goal, rate, dt, still());
  return s.x !== goal;
}

/** One instrument of a part: its stage, how it paints, how it poses. */
export type Part = {
  stage: Stage;
  paint: () => void;
  /** Advance by `dt` seconds and pose; whether it still moves. */
  step: (dt: number) => boolean;
  /** The slot's CSS size changed (and on mount). */
  resize?: (w: number, h: number) => void;
};

export type Mounted = {
  kick: () => void;
  detach: () => void;
  /** Settles once the part is drawn (or refused); the host hides its poster then. */
  ready: Promise<void>;
};

const instruments = new WeakMap<Part, Instrument<WebGLRenderer>>();

function instrumentOf(part: Part): Instrument<WebGLRenderer> {
  let instrument = instruments.get(part);
  if (!instrument) {
    instrument = {
      scene: part.stage.scene,
      camera: part.stage.camera,
      setup: (renderer) => {
        part.stage.scene.environment = room(renderer);
      },
      paint: () => {
        paintStage(part.stage);
        part.paint();
      },
      step: part.step,
    };
    instruments.set(part, instrument);
  }
  return instrument;
}

/**
 * Show `part` in `host` (a sized, positioned element). The camera follows the
 * host's CSS box, so the part draws at 1 unit per pixel. A part can move
 * between hosts (a navigation, a lamp that follows the knob) and keeps its
 * pose. Returns its kick and the cleanup, which detaches without disposing.
 */
export function mount(
  host: HTMLElement,
  part: Part,
  options: BenchOptions
): Mounted {
  const instrument = instrumentOf(part);
  const { camera, size } = part.stage;
  const measure = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w === size.w && h === size.h) return false;
    size.w = w;
    size.h = h;
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
    part.resize?.(w, h);
    return true;
  };
  size.w = size.h = -1;
  measure();
  const kick = () => bench.kick(instrument);
  const sizer = new ResizeObserver(() => {
    if (measure()) kick();
  });
  sizer.observe(host);
  const attached = attachWarm(host, instrument, options);
  return {
    kick,
    ready: attached.ready,
    detach: () => {
      sizer.disconnect();
      attached.detach();
    },
  };
}

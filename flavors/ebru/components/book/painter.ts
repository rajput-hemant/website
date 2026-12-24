import { firstBand, nextBand } from "@/flavors/ebru/lib/bands";
import { decodePull } from "@/flavors/ebru/lib/marbling/board";
import {
  MARBLE_GLSL,
  MAX_INKS,
  MAX_OPS,
} from "@/flavors/ebru/lib/marbling/glsl";
import { compile, OP_FLOATS } from "@/flavors/ebru/lib/marbling/marble";
import { channels } from "@/flavors/ebru/lib/marbling/pigments";
import { CROPS, pull, type CropName } from "@/flavors/ebru/lib/marbling/raster";
import { sheetFor, type Sheet } from "@/flavors/ebru/lib/marbling/sheet";

/**
 * Pulls the sample book's sheets into their canvases, in the browser, from
 * the same model the server and the live bath read. With WebGL2 the walk
 * runs in a small shader of its own, at the screen's density; without it,
 * in plain script at a lower density, in idle moments.
 *
 * The main thread never waits on the GPU. A sheet is drawn in bands of
 * rows, each followed by a fence that is polled once a frame; the next
 * band is drawn only once the last is done, and the sheet is copied out
 * (the one read back) only once its last band is. So a software GL that
 * takes seconds a sheet (and compiles the walk at its first draw) holds
 * the GPU, not the page: a press or a key is never kept waiting. The
 * program is linked in parallel where the driver can, and polled too.
 * Bands are sized from how long the last took, to keep each short, so the
 * live bath (which shares the GPU) is never held up for long either. Jobs
 * are queued as canvases come near the view, and everything still queued
 * is pulled at once before the page prints. When the queue has been empty
 * a while, the GL side is freed (the context is released), and made again
 * on the next job.
 */

type Job = {
  canvas: HTMLCanvasElement;
  pull: string;
  crop: CropName;
  /**
   * A pull at a size of its own, into a canvas off the page (the reader's
   * pull to keep): called once it is copied out.
   */
  sized?: { w: number; h: number; done: () => void };
  /**
   * The box (CSS pixels) to pull a canvas at when it has none now: a
   * poster that paper hides until it is pulled.
   */
  box?: { width: number; height: number } | undefined;
};

/** The job being pulled, band by band. */
type Pulling = {
  job: Job;
  sheet: Sheet;
  w: number;
  h: number;
  /** Rows pulled (and done) so far, from the top. */
  row: number;
  gpu: boolean;
  /** The GL side this pull's ops were uploaded to. */
  on: Gl | null;
  /**
   * The GPU's band in flight: its fence, rows, when it was drawn, and how
   * many times its fence has been looked at.
   */
  fence: WebGLSync | null;
  rows: number;
  drawnAt: number;
  looks: number;
  /** Script only: where the bands go; the job's canvas gets it whole. */
  scratch: CanvasRenderingContext2D | null;
};

const queue: Job[] = [];
const sheets = new Map<string, Sheet | null>();
let scheduled = false;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

function sheetOf(text: string): Sheet | null {
  if (sheets.has(text)) return sheets.get(text) ?? null;
  const p = decodePull(text);
  const whole = p ? sheetFor(p.source, p.index, p.latest) : null;
  // A recipe's test tile: the sheet made only so far.
  const sheet =
    whole && p?.upTo !== undefined
      ? { ...whole, ops: whole.ops.slice(0, p.upTo) }
      : whole;
  sheets.set(text, sheet);
  return sheet;
}

const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
${MARBLE_GLSL}
uniform vec4 uCrop;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 f = gl_FragCoord.xy / uSize;
  vec2 p = vec2(mix(uCrop.x, uCrop.z, f.x), mix(uCrop.w, uCrop.y, f.y));
  vec2 px = (uCrop.zw - uCrop.xy) / uSize;
  outColor = vec4(sheetColour(p, px), 1.0);
}
`;

type Gl = {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  program: WebGLProgram;
  ops: WebGLTexture;
  buffer: WebGLBuffer;
  at: Record<string, WebGLUniformLocation | null>;
  /** The driver is still linking the program (in parallel). */
  linking: boolean;
};

let gpu: Gl | null = null;
let noGpu = false;

/** KHR_parallel_shader_compile's COMPLETION_STATUS_KHR. */
const COMPLETION_STATUS = 0x91b1;

function shaderOf(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/**
 * Makes the GL side. The program is compiled and linked, but its status
 * is read only once the driver says it is done where it can say so
 * (`ready`), as reading it sooner waits for the compile.
 */
function makeGpu(): Gl | null {
  if (noGpu) return null;
  if (gpu) return gpu;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    stencil: false,
    alpha: false,
    // The bands of a sheet build up over several tasks before the copy.
    preserveDrawingBuffer: true,
  });
  if (!gl) {
    noGpu = true;
    return null;
  }
  const parallel = gl.getExtension("KHR_parallel_shader_compile") !== null;
  const vs = shaderOf(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = shaderOf(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  const ops = gl.createTexture();
  const buffer = gl.createBuffer();
  if (!vs || !fs || !program || !ops || !buffer) {
    noGpu = true;
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  // A context lost on its own (or released) frees only itself: the loss
  // event comes later, when a newer context may already be at work.
  canvas.addEventListener("webglcontextlost", () => {
    if (gpu?.canvas === canvas) gpu = null;
  });
  gpu = { gl, canvas, program, ops, buffer, at: {}, linking: parallel };
  return gpu;
}

/**
 * Whether the program can be used: false while the driver is still
 * linking it; null (and the GPU given up) when it failed to link.
 */
function ready(g: Gl): boolean | null {
  const { gl, program } = g;
  if (g.linking) {
    if (gl.getProgramParameter(program, COMPLETION_STATUS) === false)
      return false;
    g.linking = false;
  }
  if (Object.keys(g.at).length > 0) return true;
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    noGpu = true;
    releaseGpu();
    return null;
  }
  const names = [
    "uOps",
    "uCount",
    "uDone",
    "uPartial",
    "uInks",
    "uPaper",
    "uCrop",
    "uSize",
  ];
  for (const name of names) g.at[name] = gl.getUniformLocation(program, name);
  return true;
}

/** Frees the GL side: the program, the buffers and the context itself. */
export function releaseGpu() {
  if (!gpu) return;
  const { gl, program, ops, buffer } = gpu;
  if (current?.fence) {
    gl.deleteSync(current.fence);
    current.fence = null;
  }
  gl.deleteProgram(program);
  gl.deleteTexture(ops);
  gl.deleteBuffer(buffer);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  gpu = null;
}

const colour: [number, number, number] = [0, 0, 0];

/** Uploads the sheet's ops, inks, paper and crop for a pull of w by h. */
function setUp(g: Gl, job: Job, sheet: Sheet, w: number, h: number) {
  const { gl, canvas, program, at } = g;
  if (canvas.width < w || canvas.height < h) {
    canvas.width = Math.max(canvas.width, w);
    canvas.height = Math.max(canvas.height, h);
  }
  gl.useProgram(program);
  const count = Math.min(sheet.ops.length, MAX_OPS);
  const data = new Float32Array(Math.max(1, count) * OP_FLOATS);
  data.set(compile(sheet.ops.slice(0, count)));
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, g.ops);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA32F,
    Math.max(1, count) * 2,
    1,
    0,
    gl.RGBA,
    gl.FLOAT,
    data
  );
  gl.uniform1i(at.uOps ?? null, 0);
  gl.uniform1i(at.uCount ?? null, count);
  gl.uniform1i(at.uDone ?? null, count);
  gl.uniform1f(at.uPartial ?? null, 0);
  const inks = new Float32Array(MAX_INKS * 3);
  sheet.inks.slice(0, MAX_INKS).forEach((ink, i) => {
    channels(ink.hex, colour);
    inks.set(colour, i * 3);
  });
  gl.uniform3fv(at.uInks ?? null, inks);
  channels(sheet.paper.hex, colour);
  gl.uniform3f(at.uPaper ?? null, colour[0], colour[1], colour[2]);
  const crop = CROPS[job.crop];
  gl.uniform4f(at.uCrop ?? null, crop.x0, crop.y0, crop.x1, crop.y1);
  gl.uniform2f(at.uSize ?? null, w, h);
  const loc = gl.getAttribLocation(program, "aPos");
  gl.bindBuffer(gl.ARRAY_BUFFER, g.buffer);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
}

/**
 * Draws rows `from` to `to` (from the top) of the pull on the GPU, into
 * the GL canvas (kept between tasks), and fences them.
 */
function drawBand(g: Gl, p: Pulling, from: number, to: number) {
  const { gl } = g;
  if (p.on !== g || from === 0) {
    setUp(g, p.job, p.sheet, p.w, p.h);
    p.on = g;
  }
  gl.viewport(0, 0, p.w, p.h);
  gl.enable(gl.SCISSOR_TEST);
  // GL counts rows from the bottom.
  gl.scissor(0, p.h - to, p.w, to - from);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.SCISSOR_TEST);
  p.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  p.rows = to - from;
  p.drawnAt = performance.now();
  p.looks = 0;
}

let proof: CanvasRenderingContext2D | null = null;

/**
 * Whether the GL canvas still holds the pull: a sheet is paper or ink
 * everywhere, so a clear or pure black pixel at its middle means the
 * drawing buffer was dropped (a lost or swapped context) and copying it would blank a
 * plate that was already painted.
 */
function holdsPull(g: Gl, p: Pulling) {
  proof ??= document.createElement("canvas").getContext("2d", {
    willReadFrequently: true,
  });
  if (!proof) return true;
  proof.canvas.width = 1;
  proof.canvas.height = 1;
  proof.drawImage(
    g.canvas,
    Math.floor(p.w / 2),
    g.canvas.height - p.h + Math.floor(p.h / 2),
    1,
    1,
    0,
    0,
    1,
    1
  );
  // Cleared, the opaque buffer reads pure black; lost, it reads clear. No
  // pot or paper is either.
  const [r = 0, gr = 0, b = 0, a = 0] = proof.getImageData(0, 0, 1, 1).data;
  return a > 0 && r + gr + b > 0;
}

/**
 * Copies the finished pull out of the GL canvas into the job's canvas.
 * False (and the plate left as it was) when the buffer was dropped.
 */
function copyOut(g: Gl, p: Pulling): boolean {
  const { canvas } = p.job;
  const ctx = canvas.getContext("2d");
  if (!ctx) return true;
  // Only a plate already painted has anything to lose (a blank first pull
  // still shows the preview under it), so only a repaint pays for the look.
  if (canvas.dataset.pulled && !holdsPull(g, p)) return false;
  canvas.width = p.w;
  canvas.height = p.h;
  // The pull fills the drawing buffer's bottom-left w by h.
  ctx.drawImage(g.canvas, 0, g.canvas.height - p.h, p.w, p.h, 0, 0, p.w, p.h);
  canvas.dataset.pulled = "gpu";
  p.job.sized?.done();
  return true;
}

function bandScript(
  p: Pulling,
  ctx: CanvasRenderingContext2D,
  from: number,
  to: number
) {
  const crop = CROPS[p.job.crop];
  const sy = (crop.y1 - crop.y0) / p.h;
  const rows = to - from;
  const rgb = pull(p.sheet.ops, p.sheet.inks, p.sheet.paper, p.w, rows, {
    x0: crop.x0,
    x1: crop.x1,
    y0: crop.y0 + from * sy,
    y1: crop.y0 + to * sy,
  });
  const image = ctx.createImageData(p.w, rows);
  for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
    image.data[j] = rgb[i] ?? 0;
    image.data[j + 1] = rgb[i + 1] ?? 0;
    image.data[j + 2] = rgb[i + 2] ?? 0;
    image.data[j + 3] = 255;
  }
  ctx.putImageData(image, 0, from);
}

/** Script pulls at most this many pixels a side; the GPU at most this. */
const SCRIPT_MAX = 420;
/** Script pulls a sheet to keep (the reader's own) at most this a side. */
const SCRIPT_KEEP = 960;
const GPU_MAX = 1600;

/** The pull's size in pixels for a canvas of `rect` at `most` a side. */
function sizeFor(
  rect: { width: number; height: number },
  dpr: number,
  most: number
) {
  const scale = Math.min(dpr, most / Math.max(rect.width, rect.height));
  return {
    w: Math.max(1, Math.round(rect.width * scale)),
    h: Math.max(1, Math.round(rect.height * scale)),
  };
}

/** Starts a job: null when its sheet or canvas is gone or has no size. */
function begin(job: Job, script = false): Pulling | null {
  const sheet = sheetOf(job.pull);
  if (!sheet || !(job.sized || job.canvas.isConnected)) return null;
  // The canvas's own box, not its bounds on screen: a sheet on a fan
  // blade is turned, and its turned bounds are wider than it is.
  const rect = job.sized
    ? { width: job.sized.w, height: job.sized.h }
    : job.canvas.offsetWidth > 0 || !job.box
      ? { width: job.canvas.offsetWidth, height: job.canvas.offsetHeight }
      : job.box;
  if (!rect.width || !rect.height) return null;
  const g = script ? null : makeGpu();
  const { w, h } = g
    ? sizeFor(
        rect,
        job.sized ? 1 : Math.min(2, window.devicePixelRatio || 1),
        GPU_MAX
      )
    : sizeFor(rect, 1, job.sized ? SCRIPT_KEEP : SCRIPT_MAX);
  let scratch: CanvasRenderingContext2D | null = null;
  if (!g) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    scratch = c.getContext("2d");
    if (!scratch) return null;
  }
  return {
    job,
    sheet,
    w,
    h,
    row: 0,
    gpu: g !== null,
    on: null,
    fence: null,
    rows: 0,
    drawnAt: 0,
    looks: 0,
    scratch,
  };
}

/** Milliseconds of script a frame (or an idle moment) may spend. */
const FRAME_BUDGET = 8;
/**
 * Rows of the next GPU band (0: none drawn yet, so the first is sized from
 * the sheet's width; see `nextBand`); the script's from its measured cost.
 */
let gpuRows = 0;
/** Seconds a pixel took in script, measured on the last band. */
let scriptPerPixel = 0;
let current: Pulling | null = null;

function scriptRows(p: Pulling, ms: number) {
  if (scriptPerPixel <= 0) return Math.min(p.h - p.row, 2);
  return Math.max(
    1,
    Math.min(p.h - p.row, Math.floor(ms / (scriptPerPixel * p.w)))
  );
}

/** What a step did: more to do now, wait for the GPU, or the queue is empty. */
type Stepped = "more" | "wait" | "empty";

/**
 * The next step of the current job. A GPU job checks its band in flight:
 * still drawing, it waits; done, the next band is drawn (or, the last,
 * the sheet is copied out). `whole` (for print) draws the rest at once and
 * copies it out now.
 */
function step(ms: number, whole = false): Stepped {
  if (!current) {
    const job = queue.shift();
    if (!job) return "empty";
    current = begin(job);
    if (!current) {
      // Nothing to pull: a sheet to keep is answered blank.
      job.sized?.done();
      return "more";
    }
  }
  const p = current;
  if (!p.job.sized && !p.job.canvas.isConnected) {
    if (p.fence && p.on) p.on.gl.deleteSync(p.fence);
    current = null;
    return "more";
  }
  if (!p.gpu) {
    const ctx = p.scratch;
    if (!ctx) {
      current = null;
      return "more";
    }
    const from = p.row;
    const to = whole ? p.h : from + scriptRows(p, ms);
    const t = performance.now();
    bandScript(p, ctx, from, to);
    scriptPerPixel = (performance.now() - t) / (p.w * (to - from));
    p.row = to;
    if (p.row >= p.h) {
      const { canvas } = p.job;
      const out = canvas.getContext("2d");
      if (out) {
        canvas.width = p.w;
        canvas.height = p.h;
        out.drawImage(ctx.canvas, 0, 0);
        canvas.dataset.pulled = "script";
      }
      p.job.sized?.done();
      current = null;
    }
    return "more";
  }
  const g = makeGpu();
  if (!g || g.gl.isContextLost()) {
    // The context went mid-pull: start again in script, at its density.
    current = begin(p.job, true);
    return "more";
  }
  const usable = ready(g);
  if (usable === null) {
    current = begin(p.job, true);
    return "more";
  }
  if (!usable) {
    if (!whole) return "wait";
    g.linking = false;
    return step(ms, whole);
  }
  const { gl } = g;
  if (p.fence) {
    p.looks++;
    const done =
      whole || gl.getSyncParameter(p.fence, gl.SYNC_STATUS) === gl.SIGNALED;
    if (!done) return "wait";
    gl.deleteSync(p.fence);
    p.fence = null;
    if (!whole) {
      const took = performance.now() - p.drawnAt;
      gpuRows = nextBand(p.rows, took, p.looks === 1, GPU_MAX);
    }
    p.row += p.rows;
    p.rows = 0;
  }
  if (p.row >= p.h) {
    // A dropped buffer is pulled again in script; the plate keeps its paint.
    current = copyOut(g, p) ? null : begin(p.job, true);
    return "more";
  }
  if (gpuRows <= 0) gpuRows = firstBand(p.w);
  const to = whole ? p.h : Math.min(p.h, p.row + gpuRows);
  drawBand(g, p, p.row, to);
  if (whole) return step(ms, whole);
  return "wait";
}

function drain(deadline?: IdleDeadline) {
  scheduled = false;
  const start = performance.now();
  // At least one step each time; more while the frame has room.
  for (;;) {
    const left = deadline
      ? Math.max(2, deadline.timeRemaining() - 2)
      : FRAME_BUDGET - (performance.now() - start);
    const did = step(Math.max(2, left));
    if (did !== "more") break;
    if (performance.now() - start > FRAME_BUDGET) break;
    if (deadline && deadline.timeRemaining() < 4) break;
  }
  if (current || queue.length > 0) schedule();
  else {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(releaseGpu, 5000);
  }
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  // The GPU's bands are polled a frame apart; script runs in idle moments.
  const scripted = noGpu || (current !== null && !current.gpu);
  if (!scripted) requestAnimationFrame(() => drain());
  else if ("requestIdleCallback" in window)
    requestIdleCallback(drain, { timeout: 1000 });
  else setTimeout(() => drain(), 16);
}

/** Queues a canvas to be pulled; a canvas already queued is moved to the back. */
export function enqueue(
  canvas: HTMLCanvasElement,
  pullText: string,
  crop: CropName,
  box?: { width: number; height: number }
) {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  // A canvas asked for again (it grew) starts over at its new size.
  if (current?.job.canvas === canvas) drop();
  const at = queue.findIndex((job) => job.canvas === canvas);
  if (at >= 0) queue.splice(at, 1);
  queue.push({ canvas, pull: pullText, crop, box });
  schedule();
}

/** Forgets the current job, and its band in flight. */
function drop() {
  if (current?.fence && current.on) current.on.gl.deleteSync(current.fence);
  current = null;
}

/** Drops a canvas from the queue (it left the page). */
export function dequeue(canvas: HTMLCanvasElement) {
  if (current?.job.canvas === canvas) drop();
  const at = queue.findIndex((job) => job.canvas === canvas);
  if (at >= 0) queue.splice(at, 1);
}

/** Pulls everything still queued now, whole: the page is about to print. */
export function flush() {
  while (step(Number.POSITIVE_INFINITY, true) !== "empty") {
    // Each step pulls the rest of the current sheet at once.
  }
}

/**
 * Pulls a sheet at `w` by `h` (device pixels) into a canvas of its own,
 * off the page, in turn with the rest: the reader's pull to keep, at the
 * size it is hung. Resolves with the canvas once it is pulled.
 */
export function pullSized(
  pullText: string,
  crop: CropName,
  w: number,
  h: number
): Promise<HTMLCanvasElement> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    queue.unshift({
      canvas,
      pull: pullText,
      crop,
      sized: { w, h, done: () => resolve(canvas) },
    });
    schedule();
  });
}

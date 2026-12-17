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
 * in plain script at a lower density, in idle moments. A sheet is pulled
 * in bands of rows sized to the time a frame may spend (measured as it
 * goes), into a scratch canvas that is copied over whole at the end, so
 * no single task holds the main thread for a whole sheet however slow the
 * GPU (a software GL can take seconds a sheet). Jobs are queued as
 * canvases come near the view, and everything still queued is pulled
 * before the page prints. When the queue has been empty a while, the GL
 * side is freed (the context is released), and made again on the next job.
 */

type Job = { canvas: HTMLCanvasElement; pull: string; crop: CropName };

/** The job being pulled, band by band. */
type Pulling = {
  job: Job;
  sheet: Sheet;
  /** Where the bands go: the job's canvas gets it whole at the end. */
  scratch: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** Rows pulled so far, from the top. */
  row: number;
  gpu: boolean;
  /** The GL side this pull's ops were uploaded to. */
  on: Gl | null;
};

const queue: Job[] = [];
const sheets = new Map<string, Sheet | null>();
let scheduled = false;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

function sheetOf(text: string): Sheet | null {
  if (sheets.has(text)) return sheets.get(text) ?? null;
  const p = decodePull(text);
  const sheet = p ? sheetFor(p.source, p.index, p.latest) : null;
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
};

let gpu: Gl | null = null;
let noGpu = false;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function makeGpu(): Gl | null {
  if (noGpu) return null;
  if (gpu) return gpu;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    stencil: false,
    alpha: false,
    preserveDrawingBuffer: false,
  });
  if (!gl) {
    noGpu = true;
    return null;
  }
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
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
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    noGpu = true;
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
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
  const at: Gl["at"] = {};
  for (const name of names) at[name] = gl.getUniformLocation(program, name);
  // A context lost on its own (or released) frees only itself: the loss
  // event comes later, when a newer context may already be at work.
  canvas.addEventListener("webglcontextlost", () => {
    if (gpu?.canvas === canvas) gpu = null;
  });
  gpu = { gl, canvas, program, ops, buffer, at };
  return gpu;
}

/** Frees the GL side: the program, the buffers and the context itself. */
export function releaseGpu() {
  if (!gpu) return;
  const { gl, program, ops, buffer } = gpu;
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
 * Rows `from` to `to` (from the top) of the pull, on the GPU, copied into
 * the scratch canvas. The drawing buffer is not kept between tasks, so a
 * band is drawn and copied in one.
 */
function bandGpu(g: Gl, p: Pulling, from: number, to: number): boolean {
  const { gl, canvas } = g;
  if (gl.isContextLost()) return false;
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
  // The pull fills the drawing buffer's bottom-left w by h.
  const top = canvas.height - p.h;
  p.ctx.drawImage(
    canvas,
    0,
    top + from,
    p.w,
    to - from,
    0,
    from,
    p.w,
    to - from
  );
  return true;
}

function bandScript(p: Pulling, from: number, to: number) {
  const crop = CROPS[p.job.crop];
  const sy = (crop.y1 - crop.y0) / p.h;
  const rows = to - from;
  const rgb = pull(p.sheet.ops, p.sheet.inks, p.sheet.paper, p.w, rows, {
    x0: crop.x0,
    x1: crop.x1,
    y0: crop.y0 + from * sy,
    y1: crop.y0 + to * sy,
  });
  const image = p.ctx.createImageData(p.w, rows);
  for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
    image.data[j] = rgb[i] ?? 0;
    image.data[j + 1] = rgb[i + 1] ?? 0;
    image.data[j + 2] = rgb[i + 2] ?? 0;
    image.data[j + 3] = 255;
  }
  p.ctx.putImageData(image, 0, from);
}

/** Script pulls at most this many pixels a side; the GPU at most this. */
const SCRIPT_MAX = 420;
const GPU_MAX = 1600;

/** The pull's size in pixels for a canvas of `rect` at `most` a side. */
function sizeFor(rect: DOMRect, dpr: number, most: number) {
  const scale = Math.min(dpr, most / Math.max(rect.width, rect.height));
  return {
    w: Math.max(1, Math.round(rect.width * scale)),
    h: Math.max(1, Math.round(rect.height * scale)),
  };
}

/** Starts a job: null when its sheet or canvas is gone or has no size. */
function begin(job: Job, script = false): Pulling | null {
  const sheet = sheetOf(job.pull);
  if (!sheet || !job.canvas.isConnected) return null;
  const rect = job.canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const g = script ? null : makeGpu();
  const { w, h } = g
    ? sizeFor(rect, Math.min(2, window.devicePixelRatio || 1), GPU_MAX)
    : sizeFor(rect, 1, SCRIPT_MAX);
  const scratch = document.createElement("canvas");
  scratch.width = w;
  scratch.height = h;
  const ctx = scratch.getContext("2d");
  if (!ctx) return null;
  return { job, sheet, scratch, ctx, w, h, row: 0, gpu: g !== null, on: null };
}

/**
 * Seconds a pixel took, measured on the last band (GPU and script apart),
 * so the next band fits the frame's budget.
 */
const perPixel = { gpu: 0, script: 0 };
/** Milliseconds of pulling a frame (or an idle moment) may spend. */
const FRAME_BUDGET = 8;
/** A band of one row that took longer than this: wait for idle moments. */
const HEAVY = 40;
/**
 * Set once even a thin band took longer than a frame should (a software GL
 * or a slow device): from then on sheets are pulled only in idle moments,
 * so a press or a key is never kept waiting.
 */
let heavy = false;
let current: Pulling | null = null;

function rowsFor(p: Pulling, ms: number) {
  const cost = p.gpu ? perPixel.gpu : perPixel.script;
  if (cost <= 0) return Math.min(p.h - p.row, 2);
  return Math.max(1, Math.min(p.h - p.row, Math.floor(ms / (cost * p.w))));
}

/** Pulls the next band of the current job; false when there is none. */
function step(ms: number): boolean {
  if (!current) {
    const job = queue.shift();
    if (!job) return false;
    current = begin(job);
    if (!current) return true;
  }
  const p = current;
  if (!p.job.canvas.isConnected) {
    current = null;
    return true;
  }
  const from = p.row;
  const to = from + rowsFor(p, ms);
  const t = performance.now();
  if (p.gpu) {
    const g = makeGpu();
    if (!g || !bandGpu(g, p, from, to)) {
      // The context went mid-pull: start again in script, at its density.
      current = begin(p.job, true);
      return true;
    }
  } else bandScript(p, from, to);
  const took = performance.now() - t;
  const pixels = p.w * (to - from);
  if (p.gpu) perPixel.gpu = took / pixels;
  else perPixel.script = took / pixels;
  if (took > HEAVY && to - from <= 2) heavy = true;
  p.row = to;
  if (p.row >= p.h) {
    const { canvas } = p.job;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      canvas.width = p.w;
      canvas.height = p.h;
      ctx.drawImage(p.scratch, 0, 0);
      canvas.dataset.pulled = p.gpu ? "gpu" : "script";
    }
    current = null;
  }
  return true;
}

function drain(deadline?: IdleDeadline) {
  scheduled = false;
  const start = performance.now();
  // At least one band each time; more while the frame has room.
  for (;;) {
    const left = deadline
      ? Math.max(2, deadline.timeRemaining() - 2)
      : FRAME_BUDGET - (performance.now() - start);
    if (!step(Math.max(2, left))) break;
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
  if (!noGpu && !heavy) requestAnimationFrame(() => drain());
  else if ("requestIdleCallback" in window)
    requestIdleCallback(drain, { timeout: 1000 });
  else setTimeout(() => drain(), 16);
}

/** Queues a canvas to be pulled; a canvas already queued is moved to the back. */
export function enqueue(
  canvas: HTMLCanvasElement,
  pullText: string,
  crop: CropName
) {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  // A canvas asked for again (it grew) starts over at its new size.
  if (current?.job.canvas === canvas) current = null;
  const at = queue.findIndex((job) => job.canvas === canvas);
  if (at >= 0) queue.splice(at, 1);
  queue.push({ canvas, pull: pullText, crop });
  schedule();
}

/** Drops a canvas from the queue (it left the page). */
export function dequeue(canvas: HTMLCanvasElement) {
  if (current?.job.canvas === canvas) current = null;
  const at = queue.findIndex((job) => job.canvas === canvas);
  if (at >= 0) queue.splice(at, 1);
}

/** Pulls everything still queued now, whole: the page is about to print. */
export function flush() {
  while (step(Number.POSITIVE_INFINITY)) {
    // Each step pulls the rest of the current sheet in one band.
  }
}

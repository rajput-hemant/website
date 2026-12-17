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
 * runs in a small shader of its own (a few milliseconds a sheet, at the
 * screen's density); without it, in plain script at a lower density, a
 * sheet per idle moment. Jobs are queued as canvases come near the view,
 * and everything still queued is pulled before the page prints. When the
 * queue has been empty a while, the GL side is freed (the context is
 * released), and made again on the next job.
 */

type Job = { canvas: HTMLCanvasElement; pull: string; crop: CropName };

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

function paintGpu(
  g: Gl,
  job: Job,
  sheet: Sheet,
  w: number,
  h: number
): boolean {
  const { gl, canvas, program, at } = g;
  if (gl.isContextLost()) return false;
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
  gl.viewport(0, 0, w, h);
  const loc = gl.getAttribLocation(program, "aPos");
  gl.bindBuffer(gl.ARRAY_BUFFER, g.buffer);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const ctx = job.canvas.getContext("2d");
  if (!ctx) return false;
  job.canvas.width = w;
  job.canvas.height = h;
  // The drawing buffer's bottom-left w by h holds the sheet.
  ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  return true;
}

function paintScript(job: Job, sheet: Sheet, w: number, h: number) {
  const ctx = job.canvas.getContext("2d");
  if (!ctx) return;
  const rgb = pull(sheet.ops, sheet.inks, sheet.paper, w, h, CROPS[job.crop]);
  const image = ctx.createImageData(w, h);
  for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
    image.data[j] = rgb[i] ?? 0;
    image.data[j + 1] = rgb[i + 1] ?? 0;
    image.data[j + 2] = rgb[i + 2] ?? 0;
    image.data[j + 3] = 255;
  }
  job.canvas.width = w;
  job.canvas.height = h;
  ctx.putImageData(image, 0, 0);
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

function paint(job: Job) {
  const sheet = sheetOf(job.pull);
  if (!sheet || !job.canvas.isConnected) return;
  const rect = job.canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const g = makeGpu();
  if (g) {
    const { w, h } = sizeFor(
      rect,
      Math.min(2, window.devicePixelRatio || 1),
      GPU_MAX
    );
    if (paintGpu(g, job, sheet, w, h)) {
      job.canvas.dataset.pulled = "gpu";
      return;
    }
  }
  // No GPU, or its context was lost mid-pull: in script, at script density
  // (a pull at the GPU's density would hold the main thread for seconds).
  const { w, h } = sizeFor(rect, 1, SCRIPT_MAX);
  paintScript(job, sheet, w, h);
  job.canvas.dataset.pulled = "script";
}

/**
 * Set once a single pull took longer than a frame should: a software GL (or
 * a slow device). From then on sheets are pulled only in idle moments, so a
 * press or a key is never kept waiting behind a queue of sheets.
 */
let heavy = false;
/** Milliseconds of pulling a frame (or an idle moment) may spend. */
const FRAME_BUDGET = 8;
const HEAVY = 40;

function drain(deadline?: IdleDeadline) {
  scheduled = false;
  const start = performance.now();
  // At least one sheet each time; more while the frame has room.
  while (queue.length > 0) {
    const job = queue.shift();
    if (!job) break;
    const t = performance.now();
    paint(job);
    if (performance.now() - t > HEAVY) heavy = true;
    if (performance.now() - start > FRAME_BUDGET) break;
    if (deadline && deadline.timeRemaining() < 4) break;
  }
  if (queue.length > 0) schedule();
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
  const at = queue.findIndex((job) => job.canvas === canvas);
  if (at >= 0) queue.splice(at, 1);
  queue.push({ canvas, pull: pullText, crop });
  schedule();
}

/** Drops a canvas from the queue (it left the page). */
export function dequeue(canvas: HTMLCanvasElement) {
  const at = queue.findIndex((job) => job.canvas === canvas);
  if (at >= 0) queue.splice(at, 1);
}

/** Pulls everything still queued now: the page is about to print. */
export function flush() {
  while (queue.length > 0) {
    const job = queue.shift();
    if (job) paint(job);
  }
}

import {
  labelArt,
  sleeveArt,
  type Font,
  type Shape,
} from "@/flavors/runout/lib/art";
import { bandsFor, RECORD, type Side } from "@/flavors/runout/lib/release";
import type { StageRelease } from "@/flavors/runout/lib/stage";
import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
} from "three";

/**
 * Pressing: a release's sleeve and labels drawn once onto canvases from the
 * same generator as the SVG, plus its bands packed for the record shader.
 * At most {@link KEEP} releases stay pressed; older ones are evicted and
 * their textures disposed.
 */
export const KEEP = 4;

/** Floats per band in the shader's array: inner, outer, level, phase. */
const STRIDE = 4;

export type Pressed = {
  key: string;
  sleeve: CanvasTexture;
  /** Both sides' labels side by side: A on the left half, B on the right. */
  label: CanvasTexture;
  bands: Record<Side, Float32Array>;
  count: Record<Side, number>;
  /** The track code each band carries, for highlighting a personnel row. */
  codes: Record<Side, string[]>;
};

let families: Record<Font, string> | null = null;

/** The page's own faces, read from the theme's variables once. */
function fontFamilies(): Record<Font, string> {
  if (families) return families;
  const css = getComputedStyle(document.documentElement);
  families = {
    sans: css.getPropertyValue("--font-sans").trim() || "sans-serif",
    mono: css.getPropertyValue("--font-mono").trim() || "monospace",
  };
  return families;
}

const ALIGN: Record<"start" | "middle" | "end", CanvasTextAlign> = {
  start: "left",
  middle: "center",
  end: "right",
};

/** Draws the generator's shapes in its 1000-unit space onto a 2D context. */
export function drawShapes(
  ctx: CanvasRenderingContext2D,
  shapes: readonly Shape[]
) {
  const fonts = fontFamilies();
  for (const shape of shapes) {
    ctx.save();
    switch (shape.kind) {
      case "rect":
        ctx.globalAlpha = shape.opacity ?? 1;
        ctx.fillStyle = shape.fill;
        ctx.fillRect(shape.x, shape.y, shape.w, shape.h);
        break;
      case "fade": {
        // The same two-stop gradient as the SVG, in the same sRGB space.
        const fill = ctx.createLinearGradient(0, shape.y, 0, shape.y + shape.h);
        fill.addColorStop(0, shape.from);
        fill.addColorStop(1, shape.to);
        ctx.fillStyle = fill;
        ctx.fillRect(shape.x, shape.y, shape.w, shape.h);
        break;
      }
      case "line":
        ctx.globalAlpha = shape.opacity ?? 1;
        ctx.strokeStyle = shape.stroke;
        ctx.lineWidth = shape.width;
        ctx.beginPath();
        ctx.moveTo(shape.x1, shape.y1);
        ctx.lineTo(shape.x2, shape.y2);
        ctx.stroke();
        break;
      case "circle":
        ctx.globalAlpha = shape.opacity ?? 1;
        ctx.beginPath();
        ctx.arc(shape.cx, shape.cy, Math.max(0, shape.r), 0, Math.PI * 2);
        if (shape.fill) {
          ctx.fillStyle = shape.fill;
          ctx.fill();
        }
        if (shape.stroke) {
          ctx.strokeStyle = shape.stroke;
          ctx.lineWidth = shape.width ?? 1;
          ctx.stroke();
        }
        break;
      case "text":
        ctx.globalAlpha = shape.opacity ?? 1;
        ctx.fillStyle = shape.fill;
        ctx.font = `${shape.weight} ${shape.size}px ${fonts[shape.font]}`;
        ctx.letterSpacing = `${shape.tracking * shape.size}px`;
        ctx.textAlign = ALIGN[shape.anchor];
        ctx.textBaseline = "alphabetic";
        ctx.fillText(shape.text, shape.x, shape.y);
        break;
      case "arc":
        ctx.globalAlpha = shape.opacity ?? 1;
        ctx.fillStyle = shape.fill;
        ctx.font = `400 ${shape.size}px ${fonts[shape.font]}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        for (const glyph of shape.glyphs) {
          ctx.save();
          ctx.translate(shape.cx, shape.cy);
          ctx.rotate(glyph.angle);
          ctx.fillText(glyph.char, 0, -shape.r);
          ctx.restore();
        }
        break;
    }
    ctx.restore();
  }
}

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return { canvas, texture };
}

function paint(
  canvas: HTMLCanvasElement,
  draw: (ctx: CanvasRenderingContext2D) => void
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  draw(ctx);
}

function packBands(spec: StageRelease, side: Side) {
  const bands = bandsFor(spec.tracks[side], spec.seed);
  const out = new Float32Array(RECORD.maxBands * STRIDE);
  bands.forEach((band, i) => {
    out.set([band.inner, band.outer, band.level, band.phase], i * STRIDE);
  });
  const codes = bands.map((band) => spec.tracks[side][band.track]?.code ?? "");
  return { out, count: bands.length, codes };
}

const pressed = new Map<string, Pressed>();
let size = 1024;

/** Draws (or redraws, once the faces load) a release's sleeve and labels. */
function draw(spec: StageRelease, entry: Pressed) {
  const sleeveCanvas = entry.sleeve.image;
  const labelCanvas = entry.label.image;
  if (
    !(sleeveCanvas instanceof HTMLCanvasElement) ||
    !(labelCanvas instanceof HTMLCanvasElement)
  ) {
    return;
  }
  const art = sleeveArt(spec);
  paint(sleeveCanvas, (ctx) => {
    ctx.scale(sleeveCanvas.width / 1000, sleeveCanvas.height / 1000);
    ctx.fillStyle = art.ground;
    ctx.fillRect(0, 0, 1000, 1000);
    drawShapes(ctx, art.shapes);
    ctx.strokeStyle = "rgb(0 0 0 / 0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 998, 998);
  });
  paint(labelCanvas, (ctx) => {
    const half = labelCanvas.height / 1000;
    ctx.scale(half, half);
    drawShapes(ctx, labelArt(spec, "A"));
    ctx.translate(1000, 0);
    drawShapes(ctx, labelArt(spec, "B"));
  });
  entry.sleeve.needsUpdate = true;
  entry.label.needsUpdate = true;
}

function dispose(entry: Pressed) {
  entry.sleeve.dispose();
  entry.label.dispose();
}

/**
 * A pressed release, from the cache or pressed now. `onRedraw` fires when
 * the faces finish loading and the art was drawn again with them.
 */
export function press(spec: StageRelease, onRedraw: () => void): Pressed {
  const hit = pressed.get(spec.key);
  if (hit) {
    pressed.delete(spec.key);
    pressed.set(spec.key, hit);
    return hit;
  }
  const sleeve = canvasTexture(size, size);
  const label = canvasTexture(size * 2, size);
  const a = packBands(spec, "A");
  const b = packBands(spec, "B");
  const entry: Pressed = {
    key: spec.key,
    sleeve: sleeve.texture,
    label: label.texture,
    bands: { A: a.out, B: b.out },
    count: { A: a.count, B: b.count },
    codes: { A: a.codes, B: b.codes },
  };
  draw(spec, entry);
  if ("fonts" in document && document.fonts.status !== "loaded") {
    void document.fonts.ready.then(() => {
      if (pressed.get(spec.key) !== entry) return;
      draw(spec, entry);
      onRedraw();
    });
  }
  pressed.set(spec.key, entry);
  return entry;
}

/** Drops the oldest releases past {@link KEEP}, never one in `keep`. */
export function evict(keep: ReadonlySet<string>) {
  for (const [key, entry] of pressed) {
    if (pressed.size <= KEEP) break;
    if (keep.has(key)) continue;
    pressed.delete(key);
    dispose(entry);
  }
}

/** Frees every pressed texture, e.g. when the context is lost or the tier changes. */
export function releaseAll() {
  for (const entry of pressed.values()) dispose(entry);
  pressed.clear();
}

/** Texture size for a tier: a phone or low setting presses at half size. */
export function setPressSize(tier: number) {
  const next = tier >= 2 ? 1024 : 512;
  if (next === size) return false;
  size = next;
  releaseAll();
  return true;
}

export const pressedCount = () => pressed.size;

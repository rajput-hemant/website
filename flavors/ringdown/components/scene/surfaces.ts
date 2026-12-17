import { sequence } from "@/flavors/ringdown/lib/harmonograph/hash";
import {
  CanvasTexture,
  EquirectangularReflectionMapping,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";

/** The grain's size in texels; a power of two, so it mips and repeats. */
const GRAIN = 512;
/** Lines of grain down the texture: one engraver's hatch every few pixels. */
const GRAIN_LINES = 84;

function canvas(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return { el, ctx: el.getContext("2d") };
}

/**
 * The wood's grain as an engraver cuts it: long, close, slightly wandering
 * lines of varying weight over white, so it only darkens the wood's own
 * colour. Every line repeats across the texture's width (whole sine
 * periods), so the grain tiles without a seam. Seeded: the same table
 * every time. Null where there is no 2D canvas.
 */
export function grainTexture(): CanvasTexture | null {
  const { el, ctx } = canvas(GRAIN, GRAIN);
  if (!ctx) return null;
  const next = sequence(0x5eed_9a1e);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, GRAIN, GRAIN);
  const pitch = GRAIN / GRAIN_LINES;
  for (let i = 0; i < GRAIN_LINES; i++) {
    const y0 = (i + 0.5) * pitch + (next() - 0.5) * pitch * 0.5;
    const k1 = 1 + Math.floor(next() * 3);
    const k2 = 4 + Math.floor(next() * 5);
    const a1 = 1.2 + next() * 2.6;
    const a2 = 0.3 + next() * 0.7;
    const p1 = next() * Math.PI * 2;
    const p2 = next() * Math.PI * 2;
    // Late wood is darker and a little heavier than early wood.
    const late = next() < 0.28;
    ctx.strokeStyle = `rgba(40, 24, 10, ${(late ? 0.15 : 0.06) + next() * 0.06})`;
    ctx.lineWidth = late ? 1.5 + next() : 0.7 + next() * 0.6;
    for (const dy of [0, GRAIN, -GRAIN]) {
      ctx.beginPath();
      for (let x = 0; x <= GRAIN; x += 8) {
        const w = (x / GRAIN) * Math.PI * 2;
        const y =
          y0 + dy + a1 * Math.sin(k1 * w + p1) + a2 * Math.sin(k2 * w + p2);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  const texture = new CanvasTexture(el);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}

/**
 * The room the brass and steel reflect, as a small equirectangular sky the
 * renderer prefilters once: a bright north window high on the left, a
 * paler wall, and the dark floor and bench below. Metal without a room to
 * reflect reads as brown plastic; with one it reads as turned brass.
 */
export function roomTexture(): CanvasTexture | null {
  const width = 256;
  const height = 128;
  const { el, ctx } = canvas(width, height);
  if (!ctx) return null;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#f4efe4");
  sky.addColorStop(0.36, "#e2dacb");
  sky.addColorStop(0.5, "#b0a491");
  sky.addColorStop(0.62, "#6e604f");
  sky.addColorStop(1, "#3a3027");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  // The window: soft-edged, up and to the left of the instrument.
  const glow = ctx.createRadialGradient(70, 40, 2, 70, 40, 36);
  glow.addColorStop(0, "rgba(255, 252, 244, 1)");
  glow.addColorStop(0.55, "rgba(255, 248, 232, 0.65)");
  glow.addColorStop(1, "rgba(255, 248, 232, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height / 2);
  // A second, cooler light across the room, for the rim on the right.
  const rim = ctx.createRadialGradient(196, 46, 1, 196, 46, 20);
  rim.addColorStop(0, "rgba(220, 228, 240, 0.8)");
  rim.addColorStop(1, "rgba(220, 228, 240, 0)");
  ctx.fillStyle = rim;
  ctx.fillRect(140, 0, 116, height / 2);
  const texture = new CanvasTexture(el);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

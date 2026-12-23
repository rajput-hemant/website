import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";

/** Where the graticule starts to fade, as a share of its radius (`.plate-graticule`'s mask). */
const FADE_AT = 0.45;

/** A computed `rgb()` or `rgba()` colour with its alpha at 0. */
const transparent = (color: string) =>
  color.replace(
    /^rgba?\(([^,]+),([^,]+),([^,)]+)(?:,[^)]*)?\)$/,
    "rgba($1,$2,$3, 0)"
  );

/** The photograph's longest side, in texels, however large the bench. */
const MAX_SIDE = 2048;

/**
 * A photograph of the plate, for the glass to refract: the bench's ground,
 * the matter under the glass (glow, graticule, ring), then every `[data-plate-rule]`, `[data-plate-scale]` and
 * `[data-plate-text]` inside the plate, at their real positions, fonts and
 * colours. Drawn only when the plate changes (a new plate, a theme, a
 * resize, fonts arriving), never per frame. Every text element is a single
 * line by design, so its line box gives the baseline.
 */
export function createPlateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 2;
  const ctx = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;

  const range = document.createRange();

  function text(
    g: CanvasRenderingContext2D,
    el: HTMLElement,
    left: number,
    top: number
  ) {
    const value = el.textContent;
    if (!value) return;
    const cs = getComputedStyle(el);
    const content =
      cs.textTransform === "uppercase" ? value.toUpperCase() : value;
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    g.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
    g.fillStyle = cs.color;
    // The text's own box, not its element's: a title or a readout may sit
    // in a box wider than it, so its element never moves when it changes.
    range.selectNodeContents(el);
    const box = range.getBoundingClientRect();
    // Not set on this bench (hidden by its width, say): nothing to draw.
    if (box.width < 1 || box.height < 1) return;
    const metrics = g.measureText(content);
    const ascent = metrics.fontBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent;
    const baseline =
      box.top - top + (box.height - (ascent + descent)) / 2 + ascent;
    g.fillText(content, box.left - left, baseline);
  }

  /**
   * The matter under the glass, as plate-matter.tsx sets it: the dark
   * field's light table (a radial glow filling its box's oval), the
   * graticule (every column and row line, every fourth stronger, fading out
   * toward the edge of its oval) and the reticle ring.
   */
  function matter(
    g: CanvasRenderingContext2D,
    plate: HTMLElement,
    left: number,
    top: number
  ) {
    const oval = (r: DOMRect) => {
      g.beginPath();
      g.ellipse(
        r.left - left + r.width / 2,
        r.top - top + r.height / 2,
        r.width / 2,
        r.height / 2,
        0,
        0,
        Math.PI * 2
      );
    };
    for (const el of plate.querySelectorAll<HTMLElement>("[data-plate-glow]")) {
      const r = el.getBoundingClientRect();
      const color = getComputedStyle(el).color;
      if (r.width < 1 || r.height < 1 || /\/ 0\)$|, 0\)$/.test(color)) continue;
      g.save();
      g.translate(r.left - left + r.width / 2, r.top - top + r.height / 2);
      g.scale(r.width / 2, r.height / 2);
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      glow.addColorStop(0, color);
      glow.addColorStop(1, transparent(color));
      g.fillStyle = glow;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    for (const el of plate.querySelectorAll<HTMLElement>("[data-plate-grid]")) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const cs = getComputedStyle(el);
      const cols = Number(el.dataset.cols) || 1;
      const rows = Number(el.dataset.rows) || 1;
      // Drawn in the oval's own unit box, so one radial gradient fades the
      // lines out toward its edge as the CSS mask does (solid to FADE_AT).
      const sx = r.width / 2;
      const sy = r.height / 2;
      g.save();
      g.translate(r.left - left + sx, r.top - top + sy);
      g.scale(sx, sy);
      const fade = (color: string) => {
        const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        gradient.addColorStop(0, color);
        gradient.addColorStop(FADE_AT, color);
        gradient.addColorStop(1, transparent(color));
        return gradient;
      };
      const minor = fade(cs.color);
      const major = fade(cs.borderTopColor);
      const lineX = 1 / sx;
      const lineY = 1 / sy;
      for (let i = 0; i <= cols; i++) {
        g.fillStyle = i % 4 === 0 ? major : minor;
        g.fillRect(-1 + (2 * i) / cols, -1, lineX, 2);
      }
      for (let i = 0; i <= rows; i++) {
        g.fillStyle = i % 4 === 0 ? major : minor;
        g.fillRect(-1, -1 + (2 * i) / rows, 2, lineY);
      }
      g.restore();
    }
    for (const el of plate.querySelectorAll<HTMLElement>("[data-plate-ring]")) {
      const r = el.getBoundingClientRect();
      g.strokeStyle = getComputedStyle(el).borderTopColor;
      g.lineWidth = 1;
      oval(new DOMRect(r.left + 0.5, r.top + 0.5, r.width - 1, r.height - 1));
      g.stroke();
    }
  }

  /**
   * Draws `plate` as it sits over `host`, at `scale` texels per CSS pixel.
   * Returns false when there was nothing to measure yet.
   */
  function draw(
    host: HTMLElement,
    plate: HTMLElement | null,
    scale: number,
    ground: string
  ): boolean {
    if (!ctx) return false;
    const frame = host.getBoundingClientRect();
    if (frame.width < 1 || frame.height < 1) return false;
    const texels = Math.min(
      scale,
      MAX_SIDE / Math.max(frame.width, frame.height)
    );
    const width = Math.max(2, Math.round(frame.width * texels));
    const height = Math.max(2, Math.round(frame.height * texels));
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
      // The GPU copy was sized for the old canvas; the next upload starts fresh.
      texture.dispose();
    }
    ctx.setTransform(width / frame.width, 0, 0, height / frame.height, 0, 0);
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, frame.width, frame.height);
    if (plate) {
      matter(ctx, plate, frame.left, frame.top);
      for (const el of plate.querySelectorAll<HTMLElement>(
        "[data-plate-rule]"
      )) {
        const r = el.getBoundingClientRect();
        ctx.fillStyle = getComputedStyle(el).backgroundColor;
        ctx.fillRect(r.left - frame.left, r.top - frame.top, r.width, r.height);
      }
      for (const el of plate.querySelectorAll<HTMLElement>(
        "[data-plate-scale]"
      )) {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const step = parseFloat(cs.getPropertyValue("--tick")) || 12;
        ctx.fillStyle = cs.color;
        for (let x = 0; x <= r.width; x += step) {
          ctx.fillRect(r.left - frame.left + x, r.top - frame.top, 1, r.height);
        }
      }
      for (const el of plate.querySelectorAll<HTMLElement>(
        "[data-plate-text]"
      )) {
        text(ctx, el, frame.left, frame.top);
      }
    }
    texture.needsUpdate = true;
    return true;
  }

  /**
   * The title's box on the plate in plate uv (min x, min y, max x, max y,
   * +y up as the texture is read), padded by `pad` of a line, written into
   * `out`. Returns false when the plate has no title.
   */
  function titleBox(
    host: HTMLElement,
    plate: HTMLElement | null,
    pad: number,
    out: { set: (x: number, y: number, z: number, w: number) => unknown }
  ): boolean {
    const frame = host.getBoundingClientRect();
    if (!plate || frame.width < 1 || frame.height < 1) return false;
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    let line = 0;
    for (const el of plate.querySelectorAll<HTMLElement>(
      "[data-plate-title]"
    )) {
      range.selectNodeContents(el);
      const box = range.getBoundingClientRect();
      if (box.width < 1) continue;
      left = Math.min(left, box.left);
      top = Math.min(top, box.top);
      right = Math.max(right, box.right);
      bottom = Math.max(bottom, box.bottom);
      line = Math.max(line, box.height);
    }
    if (line === 0) return false;
    const px = line * pad;
    out.set(
      (left - px - frame.left) / frame.width,
      1 - (bottom + px - frame.top) / frame.height,
      (right + px - frame.left) / frame.width,
      1 - (top - px - frame.top) / frame.height
    );
    return true;
  }

  return {
    texture,
    draw,
    titleBox,
    dispose() {
      texture.dispose();
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}

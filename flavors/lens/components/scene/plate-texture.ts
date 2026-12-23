import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";

/** The photograph's longest side, in texels, however large the bench. */
const MAX_SIDE = 2048;

/**
 * A photograph of the plate, for the glass to refract: the bench's ground,
 * then every `[data-plate-rule]`, `[data-plate-scale]` and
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
    const metrics = g.measureText(content);
    const ascent = metrics.fontBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent;
    const baseline =
      box.top - top + (box.height - (ascent + descent)) / 2 + ascent;
    g.fillText(content, box.left - left, baseline);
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

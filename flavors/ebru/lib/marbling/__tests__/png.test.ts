import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";

import { encodeIndexed, encodePng } from "../png";

/** Reads a palette or truecolour PNG (8-bit, filter 0 rows for a palette) back to RGB. */
function decode(png: Uint8Array) {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let at = 8;
  let width = 0;
  let height = 0;
  let depth = 8;
  let type = 2;
  let palette = new Uint8Array(0);
  const data: Uint8Array[] = [];
  while (at < png.length) {
    const len = view.getUint32(at);
    const kind = String.fromCharCode(...png.subarray(at + 4, at + 8));
    const body = png.subarray(at + 8, at + 8 + len);
    if (kind === "IHDR") {
      const h = new DataView(body.buffer, body.byteOffset, body.byteLength);
      width = h.getUint32(0);
      height = h.getUint32(4);
      depth = body[8] ?? 8;
      type = body[9] ?? 2;
    } else if (kind === "PLTE") palette = body.slice();
    else if (kind === "IDAT") data.push(body.slice());
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(data));
  return { width, height, depth, type, palette, raw };
}

/** A sheet-like image: a few flat inks with a soft edge between them. */
function sample(colours: number) {
  const w = 32;
  const h = 32;
  const rgb = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = Math.floor(((x + y * 3) % colours) + 0.5);
      rgb.set(
        [(k * 37) % 256, (k * 91) % 256, (k * 53) % 256],
        (y * w + x) * 3
      );
    }
  return { rgb, w, h };
}

describe("png", () => {
  it("writes a sheet of a few dozen colours as the exact palette image", () => {
    const { rgb, w, h } = sample(30);
    const png = encodeIndexed(rgb, w, h);
    expect(png).not.toBeNull();
    const out = decode(png ?? new Uint8Array(0));
    expect([out.width, out.height, out.depth, out.type]).toEqual([w, h, 8, 3]);
    for (let y = 0; y < h; y++) {
      expect(out.raw[y * (w + 1)]).toBe(0);
      for (let x = 0; x < w; x++) {
        const k = out.raw[y * (w + 1) + 1 + x] ?? 0;
        const i = (y * w + x) * 3;
        expect([...out.palette.subarray(k * 3, k * 3 + 3)]).toEqual([
          rgb[i],
          rgb[i + 1],
          rgb[i + 2],
        ]);
      }
    }
  });

  it("packs a handful of colours at four bits a pixel", () => {
    const { rgb, w, h } = sample(9);
    const out = decode(encodeIndexed(rgb, w, h) ?? new Uint8Array(0));
    expect(out.depth).toBe(4);
    // Pixel (1, 0) is the low nibble of the first byte after the filter.
    const k = (out.raw[1] ?? 0) & 0x0f;
    expect([...out.palette.subarray(k * 3, k * 3 + 3)]).toEqual([
      rgb[3],
      rgb[4],
      rgb[5],
    ]);
  });

  it("keeps truecolour past 256 colours, and picks the smaller file", () => {
    const w = 32;
    const h = 32;
    const rgb = new Uint8Array(w * h * 3);
    for (let i = 0; i < w * h; i++)
      rgb.set([i % 256, (i >> 8) * 60, i % 7], i * 3);
    expect(encodeIndexed(rgb, w, h)).toBeNull();
    expect(decode(encodePng(rgb, w, h)).type).toBe(2);
    const few = sample(20);
    expect(decode(encodePng(few.rgb, few.w, few.h)).type).toBe(3);
  });
});

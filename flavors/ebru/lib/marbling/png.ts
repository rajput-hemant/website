import { deflateSync } from "node:zlib";

let crcTable: Uint32Array | null = null;

function crc32(bytes: Uint8Array, start: number, end: number): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = start; i < end; i++) {
    c = (crcTable[(c ^ (bytes[i] ?? 0)) & 0xff] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out, 4, 8 + data.length));
  return out;
}

const paeth = (a: number, b: number, c: number) => {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/** Joins a PNG's signature and chunks into one file. */
function file(header: Uint8Array, ...chunks: Uint8Array[]): Uint8Array {
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    ...chunks,
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

function headerOf(width: number, height: number, depth: number, type: number) {
  const header = new Uint8Array(13);
  const hv = new DataView(header.buffer);
  hv.setUint32(0, width);
  hv.setUint32(4, height);
  header[8] = depth;
  header[9] = type;
  return header;
}

/**
 * The same pixels as a palette PNG, when they hold 256 colours or fewer
 * (a sheet pulled small holds a few dozen: its inks, its paper and the
 * blends between them), packed at the fewest bits a pixel that fit: the
 * exact image in about half the bytes. Null when there are more colours.
 */
export function encodeIndexed(
  rgb: Uint8Array,
  width: number,
  height: number
): Uint8Array | null {
  const index = new Map<number, number>();
  const pixels = new Uint8Array(width * height);
  for (let i = 0; i < pixels.length; i++) {
    const key =
      ((rgb[i * 3] ?? 0) << 16) |
      ((rgb[i * 3 + 1] ?? 0) << 8) |
      (rgb[i * 3 + 2] ?? 0);
    let at = index.get(key);
    if (at === undefined) {
      if (index.size >= 256) return null;
      at = index.size;
      index.set(key, at);
    }
    pixels[i] = at;
  }
  const depth =
    index.size <= 2 ? 1 : index.size <= 4 ? 2 : index.size <= 16 ? 4 : 8;
  const perByte = 8 / depth;
  const stride = Math.ceil(width / perByte);
  // Filter 0 on every row, as the format advises for a palette.
  const raw = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (stride + 1) + 1;
    for (let x = 0; x < width; x++) {
      const shift = 8 - depth * ((x % perByte) + 1);
      const at = row + Math.floor(x / perByte);
      raw[at] = (raw[at] ?? 0) | ((pixels[y * width + x] ?? 0) << shift);
    }
  }
  const palette = new Uint8Array(index.size * 3);
  for (const [key, at] of index) {
    palette[at * 3] = (key >> 16) & 0xff;
    palette[at * 3 + 1] = (key >> 8) & 0xff;
    palette[at * 3 + 2] = key & 0xff;
  }
  return file(
    headerOf(width, height, depth, 3),
    chunk("PLTE", palette),
    chunk("IDAT", new Uint8Array(deflateSync(raw, { level: 9 })))
  );
}

/**
 * Encodes RGB bytes as a PNG: a palette PNG when the pixels allow it and
 * it comes out smaller, else an 8-bit truecolour PNG, each row taking
 * whichever filter leaves the smallest sum of residuals (the usual
 * heuristic), which suits a marbled sheet: broad flat fields and fine
 * veins. Either way the pixels are exactly the ones given.
 */
export function encodePng(
  rgb: Uint8Array,
  width: number,
  height: number
): Uint8Array {
  const truecolour = encodeTruecolour(rgb, width, height);
  const indexed = encodeIndexed(rgb, width, height);
  return indexed && indexed.length < truecolour.length ? indexed : truecolour;
}

function encodeTruecolour(
  rgb: Uint8Array,
  width: number,
  height: number
): Uint8Array {
  const stride = width * 3;
  const raw = new Uint8Array((stride + 1) * height);
  const trial = new Uint8Array(stride);
  const best = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    const up = row - stride;
    let bestSum = Infinity;
    let bestFilter = 0;
    for (let f = 0; f < 5; f++) {
      let sum = 0;
      for (let i = 0; i < stride; i++) {
        const x = rgb[row + i] ?? 0;
        const a = i >= 3 ? (rgb[row + i - 3] ?? 0) : 0;
        const b = y > 0 ? (rgb[up + i] ?? 0) : 0;
        const c = y > 0 && i >= 3 ? (rgb[up + i - 3] ?? 0) : 0;
        const v =
          f === 0
            ? x
            : f === 1
              ? x - a
              : f === 2
                ? x - b
                : f === 3
                  ? x - ((a + b) >> 1)
                  : x - paeth(a, b, c);
        const byte = v & 0xff;
        trial[i] = byte;
        sum += byte < 128 ? byte : 256 - byte;
      }
      if (sum < bestSum) {
        bestSum = sum;
        bestFilter = f;
        best.set(trial);
      }
    }
    raw[y * (stride + 1)] = bestFilter;
    raw.set(best, y * (stride + 1) + 1);
  }
  return file(
    headerOf(width, height, 8, 2),
    chunk("IDAT", new Uint8Array(deflateSync(raw, { level: 9 })))
  );
}

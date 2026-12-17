/**
 * FNV-1a over the string's code points, so a slug in any script (or an empty
 * one) always gives the same 32-bit number on the server and in the browser.
 */
export function hashString(value: string): number {
  let h = 0x811c9dc5;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    h ^= code & 0xff;
    h = Math.imul(h, 0x01000193);
    h ^= code >>> 8;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * A small deterministic sequence (mulberry32) seeded from a hash: each call
 * returns the next number in [0, 1).
 */
export function sequence(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

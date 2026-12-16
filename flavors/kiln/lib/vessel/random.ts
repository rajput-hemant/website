/**
 * Seeded randomness for the vessel generator. Nothing in a vessel comes from
 * `Math.random`: the same slug always throws the same pot.
 */

/** FNV-1a over the string's UTF-16 code units, NFC first so equal text hashes equally. */
export function hash(text: string): number {
  const s = text.normalize("NFC");
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small 32-bit generator, uniform on [0, 1). */
export function generator(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Random = ReturnType<typeof generator>;

/** A uniform number in [min, max). */
export const between = (random: Random, min: number, max: number) =>
  min + (max - min) * random();

/** One item of a non-empty list, picked by `random`. */
export function pick<T>(random: Random, items: readonly [T, ...T[]]): T {
  const i = Math.min(items.length - 1, Math.floor(random() * items.length));
  return items[i] ?? items[0];
}

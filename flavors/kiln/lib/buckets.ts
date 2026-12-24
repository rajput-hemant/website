import { tileGlazes } from "./tiles";
import type { GlazeId } from "./vessel/glaze";

/**
 * The glaze buckets on /lab: every tag the lab's tiles carry stands on the
 * bench as a bucket of glaze, in the order the tags first appear on the
 * board. Dipping the board in a bucket glazes each tile that carries that
 * tag. Positions along the bench are plain numbers, 0 at the first bucket
 * and `n - 1` at the last, so the tongs' drag, the keys and the tests read
 * the same values.
 */

export type LabTileSource = {
  slug: string;
  title: string;
  year: number;
  tags: readonly string[];
};

export type BucketTile = { slug: string; title: string; year: number };

export type Bucket = {
  /** The tag as the first tile to carry it writes it. */
  tag: string;
  glaze: GlazeId;
  /** The tiles that carry the tag, in board order. */
  tiles: BucketTile[];
};

/** How far the tongs must move sideways before they are carried. */
export const DRAG_SLOP = 8;

const key = (tag: string) => tag.trim().toLowerCase();

/** One bucket per distinct tag on the board (case and spacing aside), each with its own glaze. */
export function labBuckets(tiles: readonly LabTileSource[]): Bucket[] {
  const order: string[] = [];
  const byKey = new Map<string, { tag: string; tiles: BucketTile[] }>();
  for (const tile of tiles) {
    const seen = new Set<string>();
    for (const raw of tile.tags) {
      const k = key(raw);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      let entry = byKey.get(k);
      if (!entry) {
        entry = { tag: raw.trim(), tiles: [] };
        byKey.set(k, entry);
        order.push(k);
      }
      entry.tiles.push({ slug: tile.slug, title: tile.title, year: tile.year });
    }
  }
  const named = order.flatMap((k) => {
    const entry = byKey.get(k);
    return entry ? [entry] : [];
  });
  const glazes = tileGlazes(named.map((entry) => entry.tag));
  return named.map((entry, i) => ({
    tag: entry.tag,
    glaze: glazes[i] ?? "celadon",
    tiles: entry.tiles,
  }));
}

/** A position kept on the bench: 0 to `n - 1`, and 0 for nonsense. */
export function clampAt(at: number, n: number): number {
  if (!Number.isFinite(at) || n <= 1) return 0;
  return Math.min(n - 1, Math.max(0, at));
}

/** The bucket the tongs settle over when let go at `at`. */
export const bucketNear = (at: number, n: number): number =>
  Math.round(clampAt(at, n));

/**
 * Where the tongs are after a drag of `dx` pixels from bucket `from`, on a
 * bench `width` pixels wide cut into `n` equal bays.
 */
export function atByDrag(
  from: number,
  dx: number,
  width: number,
  n: number
): number {
  if (!(width > 0) || n <= 1) return clampAt(from, n);
  return clampAt(from + (dx / width) * n, n);
}

/** The bucket Home or End goes to; null for any other key (the radios answer the arrows). */
export function bucketByKey(key: string, n: number): number | null {
  if (n <= 0) return null;
  if (key === "Home") return 0;
  if (key === "End") return n - 1;
  return null;
}

const tilesWord = (n: number) => (n === 1 ? "tile" : "tiles");

/** The reading for a bucket: how many of the board's tiles carry its tag. */
export function sayBucket(bucket: Bucket, board: number): string {
  const n = bucket.tiles.length;
  if (n === board) {
    return board === 1
      ? "The one tile on the board carries it."
      : `All ${board} tiles on the board carry it.`;
  }
  return `${n} of the ${board} ${tilesWord(board)} on the board ${n === 1 ? "carries" : "carry"} it.`;
}

/** The reading before any dip: the bench as it stands. */
export function sayBench(buckets: readonly Bucket[], board: number): string {
  if (buckets.length === 0) {
    return board === 0
      ? "No tiles on the board yet, and no glaze on the bench."
      : "The tiles carry no tags yet, so the bench has no glaze.";
  }
  const n = buckets.length;
  return `${n} ${n === 1 ? "bucket" : "buckets"} of glaze, one for each tag on the board's ${board} ${tilesWord(board)}.`;
}

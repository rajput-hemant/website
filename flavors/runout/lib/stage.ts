import type { ArtSpec } from "./art";
import type { Release, Side, Track } from "./release";

/**
 * The turntable stage, in world units seen from straight above (x right,
 * z down the screen): a square sleeve on the left and the record slid out
 * to its right, partly still under the sleeve. The SVG poster and the live
 * scene share these numbers, so the handoff between them does not move.
 */
export const STAGE = {
  sleeve: { x: -1, z: -0.5, size: 1 },
  record: { r: 0.485 },
  /** Record centre x when slid out, and when home inside the sleeve. */
  outX: 0.3,
  inX: -0.5,
  /** How far it slides past `outX` to clear the sleeve for a turn over. */
  clearX: 0.56,
  /** The framed box, with a margin round the sleeve and the record. */
  box: { x: -1.07, z: -0.57, w: 1.925, h: 1.14 },
};

/** The pivot the light's reading line comes from, inside the frame, above and right of the record. */
export const LIGHT_PIVOT = { x: STAGE.outX + 0.49, z: -0.46 };

/** The poster's viewBox: the stage box in thousandths. */
export const stageViewBox = [
  STAGE.box.x * 1000,
  STAGE.box.z * 1000,
  STAGE.box.w * 1000,
  STAGE.box.h * 1000,
].join(" ");

/** What the scene needs to press one release: the art spec and its DOM key. */
export type StageRelease = ArtSpec & { key: string };

export type StageBoard = {
  /** The release shown at rest on this page. */
  current: number;
  releases: StageRelease[];
};

export function stageRelease(
  release: Release,
  artist: string,
  imprintLetters: string
): StageRelease {
  return {
    key: release.key,
    n: release.n,
    title: release.title,
    catalogue: release.catalogue,
    year: release.year,
    seed: release.seed,
    tracks: release.tracks,
    matrix: release.matrix,
    artist,
    imprint: imprintLetters,
    live: release.pressing.live,
  };
}

export const encodeBoard = (board: StageBoard) => JSON.stringify(board);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const str = (value: unknown, fallback = "") =>
  typeof value === "string" ? value : fallback;

const num = (value: unknown, fallback = 0) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

function tracks(value: unknown, side: Side): Track[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((t, i) => ({
    code: str(t.code, `${side}${i + 1}`),
    side,
    name: str(t.name),
  }));
}

function release(value: unknown): StageRelease | null {
  if (!isRecord(value)) return null;
  const t = isRecord(value.tracks) ? value.tracks : {};
  const m = isRecord(value.matrix) ? value.matrix : {};
  const key = str(value.key);
  if (!key) return null;
  const year = value.year;
  const n = num(value.n, 1);
  return {
    key,
    n: Number.isInteger(n) && n > 0 ? n : 1,
    title: str(value.title, "Untitled"),
    catalogue: str(value.catalogue),
    year: typeof year === "number" && Number.isFinite(year) ? year : null,
    seed: num(value.seed) >>> 0,
    tracks: { A: tracks(t.A, "A"), B: tracks(t.B, "B") },
    matrix: { A: str(m.A), B: str(m.B) },
    artist: str(value.artist),
    imprint: str(value.imprint),
    live: value.live === true,
  };
}

/** Reads a board back, dropping anything malformed; null when nothing usable is left. */
export function decodeBoard(text: string | null): StageBoard | null {
  if (!text) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.releases)) return null;
  const releases = parsed.releases
    .map(release)
    .filter((r): r is StageRelease => r !== null);
  if (releases.length === 0) return null;
  const current = Math.min(
    releases.length - 1,
    Math.max(0, Math.trunc(num(parsed.current)))
  );
  return { current, releases };
}

/** `data-scene-item` ids the stage answers to. */
export const releaseItem = (key: string) => `release:${key}`;
export const bandItem = (code: string) => `band:${code}`;

/** The release key in a `release:<key>` item id, or null. */
export function releaseKeyOf(id: string | null): string | null {
  return id?.startsWith("release:") ? id.slice(8) || null : null;
}

/** The track code in a `band:<code>` item id, or null. */
export function bandCodeOf(id: string | null): string | null {
  return id?.startsWith("band:") ? id.slice(5) || null : null;
}

export type SceneRoute = "home" | "projects" | "project";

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

/** The tonearm's pivot (and the light the sheen reads), inside the frame, above and right of the platter. */
export const LIGHT_PIVOT = { x: STAGE.outX + 0.49, z: -0.46 };

/**
 * The deck's depth, in world units above the table: the platter the
 * record lies on, the record itself, and the tonearm, pivot to stylus.
 * The sleeve leans on the platter's edge.
 */
export const DECK = {
  platterTop: 0.05,
  platterR: STAGE.record.r * 1.03,
  recordThickness: 0.008,
  arm: { length: 0.62, height: 0.085 },
};

/**
 * The camera: a raking view across the table, not straight down. `tilt`
 * is the angle from straight down (degrees); `scale` shrinks the framed
 * box so its near corners stay inside the slot. The still is drawn flat,
 * from above, and CSS lays it on the same table (`stageTilt`), so the
 * handoff to the live scene does not move.
 */
export const CAMERA = { fov: 24, tilt: 34, scale: 0.9 };

const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * The still's CSS transform: the flat drawing, in a slot that is its own
 * inline-size container, seen through the camera above. A perspective
 * equal to the camera's focal length in pixels and a rotation by the tilt
 * project the table plane exactly as the camera does.
 */
export function stageTilt(): string {
  const aspect = STAGE.box.h / STAGE.box.w;
  const focal = aspect / (2 * Math.tan(rad(CAMERA.fov) / 2));
  return `perspective(calc(100cqw * ${focal.toFixed(5)})) rotateX(${CAMERA.tilt}deg) scale(${CAMERA.scale})`;
}

/** How far up the table a thing `height` above it appears, from the camera: in plane units towards -z. */
export const rise = (height: number) => height * Math.tan(rad(CAMERA.tilt));

/**
 * The tonearm's yaw (radians, from +x towards +z, the plane seen from
 * above) that sets its stylus `reach` from the platter's centre. Of the
 * two solutions it takes the one that swings over the record's near right
 * side, as a tonearm does; out of reach it points along the line to the
 * centre or away from it, clamped.
 */
export function armYaw(reach: number): number {
  const dx = STAGE.outX - LIGHT_PIVOT.x;
  const dz = -LIGHT_PIVOT.z;
  const d = Math.hypot(dx, dz);
  const L = DECK.arm.length;
  const cos = (L * L + d * d - reach * reach) / (2 * L * d);
  const beta = Math.acos(Math.min(1, Math.max(-1, cos)));
  return Math.atan2(dz, dx) - beta;
}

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

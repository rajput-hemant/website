/**
 * The reconstruction's live state, shared by the page (the reader writes
 * it) and the lazy scene (the 3D event reads it). No imports, so it costs
 * the page next to nothing. Angles in radians.
 */
export type ReconLive = {
  /** The orbit, from the camera control, a drag and the pointer. */
  yaw: number;
  pitch: number;
  /** The readout being read: its tracks are lit. */
  lit: string;
};

export const reconLive: ReconLive = { yaw: 0, pitch: 0, lit: "" };

const listeners = new Set<() => void>();

export function setReconLive(patch: Partial<ReconLive>): void {
  let changed = false;
  if (patch.yaw !== undefined && patch.yaw !== reconLive.yaw) {
    reconLive.yaw = patch.yaw;
    changed = true;
  }
  if (patch.pitch !== undefined && patch.pitch !== reconLive.pitch) {
    reconLive.pitch = patch.pitch;
    changed = true;
  }
  if (patch.lit !== undefined && patch.lit !== reconLive.lit) {
    reconLive.lit = patch.lit;
    changed = true;
  }
  if (changed) for (const l of listeners) l();
}

export function onReconLive(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The furthest the reader can orbit the event either way, radians. */
export const ORBIT_YAW = (58 * Math.PI) / 180;
export const ORBIT_PITCH = (24 * Math.PI) / 180;

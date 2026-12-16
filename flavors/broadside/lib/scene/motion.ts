import type { Pose } from "./poses";
import { approach, bendForScroll, FLAT, type Bend } from "./sheet";

/** What moves the sheet in one frame. */
export type MotionInput = {
  /** Motion is on: with it off the sheet snaps to its pose. */
  live: boolean;
  /** Seconds since the last frame, already capped. */
  dt: number;
  /** Page scroll since the last frame, px. */
  dy: number;
  pose: Pose;
  /** Pointer over the canvas, -1..1 (the shared `input`), or null when it is not. */
  pointer: { readonly px: number; readonly py: number } | null;
  /** 1 while a new plate waits for the crest of a ruffle, else 0. */
  ruffleTarget: number;
};

/**
 * The sheet's damped state, as plain numbers: its lean toward the pointer,
 * the curl and twist scroll velocity asks for, and the ruffle that hides a
 * plate swap. `step` advances it one frame and says whether anything is
 * still moving, so the shared clock can sleep. No three.js, and no
 * allocation per frame when the caller reuses its input object.
 */
export function createSheetMotion(rest: Pose) {
  const s = {
    yaw: { value: rest.yaw },
    pitch: { value: rest.pitch },
    curl: { value: rest.curl },
    twist: { value: 0 },
    vel: { value: 0 },
    ruffle: { value: 0 },
  };
  const scroll: Bend = { ...FLAT };
  const bend: Bend = { ...FLAT };
  let phase = 0;

  function step({ live, dt, dy, pose, pointer, ruffleTarget }: MotionInput) {
    let busy = false;
    if (live) {
      busy = approach(s.vel, dy / Math.max(dt * 60, 0.5), 0.22, dt) || busy;
      if (Math.abs(s.vel.value) < 0.03 && dy === 0) s.vel.value = 0;
      busy = Math.abs(s.vel.value) > 0.03 || busy;
      bendForScroll(s.vel.value, pose.curl, scroll);
      const yaw = pose.yaw + (pointer ? pointer.px * 0.16 : 0);
      const pitch = pose.pitch + (pointer ? -pointer.py * 0.08 : 0);
      busy = approach(s.yaw, yaw, 0.12, dt) || busy;
      busy = approach(s.pitch, pitch, 0.12, dt) || busy;
      busy = approach(s.curl, scroll.curl, 0.16, dt) || busy;
      busy = approach(s.twist, scroll.twist, 0.16, dt) || busy;
      busy = approach(s.ruffle, ruffleTarget, 0.2, dt) || busy;
      if (s.ruffle.value > 0.02) phase += dt * 14;
    } else {
      s.vel.value = 0;
      s.yaw.value = pose.yaw;
      s.pitch.value = pose.pitch;
      s.curl.value = pose.curl;
      s.twist.value = 0;
      s.ruffle.value = 0;
    }
    bend.curl = s.curl.value;
    bend.twist = s.twist.value;
    bend.ruffle = s.ruffle.value * 0.1;
    bend.phase = phase;
    return busy;
  }

  return {
    step,
    /** The bend to draw; the same object every frame. */
    bend,
    get ruffle() {
      return s.ruffle.value;
    },
    get yaw() {
      return s.yaw.value;
    },
    get pitch() {
      return s.pitch.value;
    },
    /** The small roll a ruffle adds, radians. */
    get roll() {
      return s.ruffle.value * 0.04 * Math.sin(phase);
    },
  };
}

/**
 * The instrument's own judge of a slow device, as plain logic (tested in
 * `__tests__/frame-monitor.test.ts`). It reads the real time between
 * rendered frames, not the drawing's pace, so the slow opening swings
 * never look like a slow machine. It ignores the first frames after the
 * scene mounts or wakes (shader compiles and the first upload land there),
 * and any gap long enough to be the clock asleep. Over each window of
 * frames it takes the mean rate; two slow windows in a row step the pixel
 * ratio down (1.5, 1, 0.75, 0.5) before it gives up, and only a scene
 * still below `floor` at the least ratio goes to the poster. A software GL
 * under load at a desktop width holds the instrument at 0.5 where it lost
 * it at 0.75.
 */
export type MonitorStep = { kind: "dpr"; dpr: number } | { kind: "poster" };

export type FrameMonitorOptions = {
  /** Pixel ratios to try, highest first. */
  ratios: readonly number[];
  /** Frames a second below which a window is slow. */
  slow: number;
  /** Frames a second below which the least ratio gives up to the poster. */
  floor: number;
  /** Seconds of frames ignored after a mount or a wake. */
  grace: number;
  /** Seconds per window. */
  window: number;
  /** A gap longer than this (seconds) is the clock asleep, not a slow frame. */
  gap: number;
};

export const MONITOR: FrameMonitorOptions = {
  ratios: [1.5, 1, 0.75, 0.5],
  slow: 30,
  floor: 12,
  grace: 1,
  window: 1,
  gap: 0.25,
};

export function createFrameMonitor(
  startDpr: number,
  o: FrameMonitorOptions = MONITOR
) {
  // Start at the first ratio not above the canvas's own.
  let level = o.ratios.findIndex((r) => r <= startDpr + 1e-3);
  if (level < 0) level = o.ratios.length - 1;
  let warm = 0;
  let span = 0;
  let count = 0;
  let slowRuns = 0;
  let over = false;

  /** Starts afresh (a mount or a wake): the grace period again. */
  function reset() {
    warm = 0;
    span = 0;
    count = 0;
    slowRuns = 0;
  }

  /**
   * One rendered frame, `seconds` after the last. Returns a step to take,
   * or null.
   */
  function sample(seconds: number): MonitorStep | null {
    if (over) return null;
    if (!(seconds > 0) || seconds > o.gap) {
      // Asleep, or a frame after a pause: not a measure of the device.
      span = 0;
      count = 0;
      return null;
    }
    if (warm < o.grace) {
      warm += seconds;
      return null;
    }
    span += seconds;
    count++;
    if (span < o.window) return null;
    const fps = count / span;
    span = 0;
    count = 0;
    const last = level >= o.ratios.length - 1;
    const isSlow = fps < (last ? o.floor : o.slow);
    slowRuns = isSlow ? slowRuns + 1 : 0;
    if (slowRuns < 2) return null;
    slowRuns = 0;
    if (last) {
      over = true;
      return { kind: "poster" };
    }
    level++;
    // Each step down earns a fresh grace: the canvas reallocates.
    warm = 0;
    return { kind: "dpr", dpr: o.ratios[level] ?? 1 };
  }

  return { sample, reset, level: () => o.ratios[level] ?? 1 };
}

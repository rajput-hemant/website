/**
 * The garden's own judge of a slow device, copied from the kiln edition, as plain logic (tested in
 * `__tests__/frame-monitor.test.ts`). The shared monitor wants about 50
 * frames a second and steps only to a pixel ratio of 1 before it gives
 * up, which a software GL never holds through a rake and its settling at a
 * desktop width, so the first stroke there lost the live garden for the visit. This one reads the real
 * time between rendered frames, ignores the frames just after a mount, a
 * wake or a step (compiles and reallocation land there) and any gap long
 * enough to be the clock asleep, and over each window takes the mean rate.
 * Two slow windows in a row step the pixel ratio down a notch; only a
 * garden still below `floor` at the least ratio goes to the poster.
 */
export type MonitorStep = { kind: "dpr"; dpr: number } | { kind: "poster" };

export type FrameMonitorOptions = {
  /** Pixel ratios to try, highest first. */
  ratios: readonly number[];
  /** Frames a second below which a window is slow. */
  slow: number;
  /** Frames a second below which the least ratio gives up to the poster. */
  floor: number;
  /** Seconds of frames ignored after a mount, a wake or a step. */
  grace: number;
  /** Seconds per window. */
  window: number;
  /** A gap longer than this (seconds) is the clock asleep, not a slow frame. */
  gap: number;
};

export const MONITOR: FrameMonitorOptions = {
  ratios: [1.25, 1, 0.75, 0.5],
  slow: 24,
  floor: 10,
  grace: 0.5,
  window: 1,
  gap: 0.6,
};

export function createFrameMonitor(
  startDpr: number,
  o: FrameMonitorOptions = MONITOR
) {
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

  /** One rendered frame, `seconds` after the last: a step to take, or null. */
  function sample(seconds: number): MonitorStep | null {
    if (over) return null;
    if (!(seconds > 0) || seconds > o.gap) {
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
    // Each step earns a fresh grace: the canvas reallocates.
    warm = 0;
    return { kind: "dpr", dpr: o.ratios[level] ?? 1 };
  }

  return { sample, reset, dpr: () => o.ratios[level] ?? 1 };
}

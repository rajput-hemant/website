/**
 * The studio's own judge of a slow device, as plain logic (tested in
 * `__tests__/frame-monitor.test.ts`). The shared monitor wants about 50
 * frames a second and steps only to a pixel ratio of 1 before it gives
 * up, which a software GL never holds through a six second throw at a
 * desktop width, so the first throw there lost the live pot for the visit. This one reads the real
 * time between rendered frames, ignores the frames just after a mount, a
 * wake or a step (compiles and reallocation land there) and any gap long
 * enough to be the clock asleep, and over each window takes the mean rate.
 * Two slow windows in a row step the pixel ratio down a notch; only a
 * pot still below `floor` at the least ratio goes to the poster.
 *
 * It climbs back too: `climb` fast windows in a row (at `fast` frames a
 * second or more, well clear of `slow`, so a rate near the line does not
 * see-saw) step the ratio up a notch, never above where it started. A
 * notch that has failed twice is not tried again. A long gap is the clock
 * asleep only when it stands alone: `stalls` of them in a row, with no
 * ordinary frame between and no wake to reset them, is a device drawing
 * under two frames a second, and that goes straight to the poster.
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
  /** Frames a second at or above which a window is fast. */
  fast: number;
  /** Fast windows in a row before the ratio steps back up. */
  climb: number;
  /** Long gaps in a row, nothing between, that mean a device too slow to judge by windows. */
  stalls: number;
};

export const MONITOR: FrameMonitorOptions = {
  ratios: [1.25, 1, 0.75, 0.5],
  slow: 24,
  floor: 10,
  grace: 0.5,
  window: 1,
  gap: 0.6,
  fast: 45,
  climb: 4,
  stalls: 4,
};

/** The ratio the visitor's "Low" starts at, and the most it climbs to. */
export const LOW_RATIO = 0.75;

/** Where a monitor starts: the session's ratio, capped at "Low". */
export function startRatio(sessionDpr: number, low: boolean) {
  return low ? Math.min(sessionDpr, LOW_RATIO) : sessionDpr;
}

export function createFrameMonitor(
  startDpr: number,
  o: FrameMonitorOptions = MONITOR
) {
  let level = o.ratios.findIndex((r) => r <= startDpr + 1e-3);
  if (level < 0) level = o.ratios.length - 1;
  const top = level;
  /** How often each notch has been stepped down from. */
  const failed = o.ratios.map(() => 0);
  let warm = 0;
  let span = 0;
  let count = 0;
  let slowRuns = 0;
  let fastRuns = 0;
  let stalled = 0;
  let over = false;

  /** Starts afresh (a mount or a wake): the grace period again. */
  function reset() {
    warm = 0;
    span = 0;
    count = 0;
    slowRuns = 0;
    fastRuns = 0;
    stalled = 0;
  }

  function moveTo(next: number): MonitorStep {
    level = next;
    slowRuns = 0;
    fastRuns = 0;
    // Each step earns a fresh grace: the canvas reallocates.
    warm = 0;
    return { kind: "dpr", dpr: o.ratios[level] ?? 1 };
  }

  /** One rendered frame, `seconds` after the last: a step to take, or null. */
  function sample(seconds: number): MonitorStep | null {
    if (over) return null;
    if (!(seconds > 0)) return null;
    if (seconds > o.gap) {
      span = 0;
      count = 0;
      stalled++;
      if (stalled < o.stalls) return null;
      over = true;
      return { kind: "poster" };
    }
    stalled = 0;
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
    fastRuns = fps >= o.fast ? fastRuns + 1 : 0;
    if (slowRuns >= 2) {
      if (last) {
        over = true;
        return { kind: "poster" };
      }
      failed[level] = (failed[level] ?? 0) + 1;
      return moveTo(level + 1);
    }
    const up = level - 1;
    if (fastRuns >= o.climb && up >= top && (failed[up] ?? 0) < 2) {
      return moveTo(up);
    }
    if (fastRuns >= o.climb) fastRuns = 0;
    return null;
  }

  return { sample, reset, dpr: () => o.ratios[level] ?? 1 };
}

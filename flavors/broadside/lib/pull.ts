/**
 * A pull: how far a sheet of paper has been drawn out of the press, 0 (in)
 * to 1 (all the way out), moved by a drag along one axis or by the keys a
 * slider answers. Plain numbers, so the galley on Now and the proof press
 * on Lab share it and the tests read it directly.
 */

/** One arrow key's worth of pull. */
export const PULL_STEP = 0.1;
/** One Page Up or Page Down's worth. */
export const PULL_PAGE = 0.25;

export const clampPull = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

/**
 * The pull after dragging `delta` pixels along a run `length` pixels long,
 * from a pull of `start` when the press began.
 */
export function pullByDrag(
  start: number,
  delta: number,
  length: number
): number {
  if (!(length > 0)) return clampPull(start);
  return clampPull(start + delta / length);
}

/**
 * The pull a key moves `value` to, as a slider does (arrows a step, Page
 * keys a quarter, Home in, End out); null for a key the pull ignores.
 * `forward` names the arrows that pull the paper out: down for a sheet
 * hanging from its roller, right for a sheet laid across a bed.
 */
export function pullByKey(
  value: number,
  key: string,
  forward: "down" | "right"
): number | null {
  const out = forward === "down" ? "ArrowDown" : "ArrowRight";
  const back = forward === "down" ? "ArrowUp" : "ArrowLeft";
  // The other pair of arrows answers too, the way a slider's does.
  const outToo = forward === "down" ? "ArrowRight" : "ArrowUp";
  const backToo = forward === "down" ? "ArrowLeft" : "ArrowDown";
  switch (key) {
    case out:
    case outToo:
      return clampPull(value + PULL_STEP);
    case back:
    case backToo:
      return clampPull(value - PULL_STEP);
    case "PageDown":
      return clampPull(
        forward === "down" ? value + PULL_PAGE : value - PULL_PAGE
      );
    case "PageUp":
      return clampPull(
        forward === "down" ? value - PULL_PAGE : value + PULL_PAGE
      );
    case "Home":
      return 0;
    case "End":
      return 1;
    default:
      return null;
  }
}

/** How many of `lines` lines, each ending at a fraction of the strip in `ends`, a pull shows whole. */
export function linesOut(pull: number, ends: readonly number[]): number {
  let n = 0;
  for (const end of ends) if (end <= pull + 1e-3) n++;
  return n;
}

/** The pull that just shows the line ending at `end` (0..1 down the strip), never less than `pull`. */
export function pullToShow(pull: number, end: number): number {
  return clampPull(Math.max(pull, end + 0.02));
}

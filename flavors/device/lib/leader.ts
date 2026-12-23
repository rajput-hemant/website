/**
 * The product page's leader, as geometry: from the part on the unit, out
 * across the stage to a shoulder, then level to the text it belongs to.
 * Pure, in the overlay's pixels, so it is unit-tested without a layout.
 */
type Point = { x: number; y: number };
type Box = { left: number; top: number; right: number; bottom: number };

export type LeaderInput = {
  /** Wide screens put the text beside the stage; phones put it below. */
  wide: boolean;
  /** Which side of the stage the text is on. */
  side: "left" | "right";
  /** The part's point on screen, as the scene placed it. */
  part: Point;
  /** The unit's slot. */
  stage: Box;
  /**
   * The text's near edge (`right` for text on the left, `left` for text on
   * the right) and the height of its part label.
   */
  text: { left: number; right: number; y: number };
  label: { width: number; height: number };
};

export type LeaderPath = {
  /** An SVG polyline's points. */
  points: string;
  dot: Point;
  /** The label's top left. */
  label: Point;
};

const INSET = 8;
const GAP = 10;
/** On a phone, the leader's run down the stage's side. */
const MARGIN = 14;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(Math.max(v, lo), Math.max(lo, hi));

const fmt = (points: readonly Point[]) =>
  points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

export function leaderPath({
  wide,
  side,
  part,
  stage,
  text,
  label,
}: LeaderInput): LeaderPath {
  // A part turned out of frame still gets its dot, on the stage's edge.
  const dot = {
    x: clamp(part.x, stage.left + INSET, stage.right - INSET),
    y: clamp(part.y, stage.top + INSET, stage.bottom - INSET),
  };

  if (!wide) {
    // The text is under the stage. Out sideways to the nearer margin, then
    // down the margin to the stage's foot, so the line runs round the unit
    // instead of down through its body.
    const foot = stage.bottom - 1;
    const left = dot.x - stage.left <= stage.right - dot.x;
    const x = left ? stage.left + MARGIN : stage.right - MARGIN;
    return {
      points: fmt([dot, { x, y: dot.y }, { x, y: foot }]),
      dot,
      label: {
        x: left ? x + GAP : x - GAP - label.width,
        y: foot - label.height - INSET,
      },
    };
  }

  // The shoulder runs level with the text's part label, kept on the stage.
  const y = clamp(
    text.y,
    stage.top + label.height + INSET,
    stage.bottom - INSET
  );
  const run = label.width + GAP * 2;
  if (side === "left") {
    const edge = stage.left;
    const knee = clamp(dot.x, edge, edge + run);
    return {
      points: fmt([dot, { x: knee, y }, { x: text.right + GAP, y }]),
      dot,
      label: { x: edge + GAP, y: y - label.height - 3 },
    };
  }
  const edge = stage.right;
  const knee = clamp(dot.x, edge - run, edge);
  return {
    points: fmt([dot, { x: knee, y }, { x: text.left - GAP, y }]),
    dot,
    label: { x: edge - GAP - label.width, y: y - label.height - 3 },
  };
}

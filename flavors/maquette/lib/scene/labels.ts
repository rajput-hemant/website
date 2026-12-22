/** A pin's label box on screen, at its natural place over its piece. */
export type LabelBox = { x: number; y: number; w: number; h: number };

/**
 * How far each pin must rise so no two labels overlap: working up from the
 * lowest on screen (the nearest pieces), a label that would cover one
 * already placed climbs above it, but never above `floor` (the stage's top
 * edge), so a crowded model overlaps a little instead of spilling onto the
 * page. Returns the rise for each box, in order.
 */
export function stackLabels(
  boxes: readonly LabelBox[],
  gap = 2,
  floor = Number.NEGATIVE_INFINITY
): number[] {
  const order = boxes
    .map((box, i) => ({ box, i }))
    .sort((a, b) => b.box.y - a.box.y);
  const placed: LabelBox[] = [];
  const rise = boxes.map(() => 0);
  for (const { box, i } of order) {
    let y = box.y;
    for (let moved = true; moved;) {
      moved = false;
      for (const p of placed) {
        const across = box.x < p.x + p.w && p.x < box.x + box.w;
        const over = y < p.y + p.h + gap && p.y < y + box.h + gap;
        // Only ever upward: at the far, huge coordinates of a pin whose
        // piece is off the stage (a dolly in close), rounding can make the
        // step zero, and a step that does not climb would loop for ever.
        const up = p.y - box.h - gap;
        if (across && over && up < y) {
          y = up;
          moved = true;
        }
      }
    }
    y = Math.max(y, Math.min(floor, box.y));
    placed.push({ ...box, y });
    rise[i] = box.y - y;
  }
  return rise;
}

/**
 * Which labels still cover another once `rise` is applied: where the floor
 * stopped a climb, a crowded stage (a phone) would print names over names.
 * Working from the nearest piece up, a label that would cover a name
 * already shown is marked terse and shows its number alone.
 *
 * A terse label keeps its pin (the `pin`-wide disc at the box's left, or at
 * its right when `flips[i]` is set), and that disc can still land on a name
 * shown earlier: such a name goes terse too, so a number never sits on
 * another pin's words.
 */
export function terseLabels(
  boxes: readonly LabelBox[],
  rise: readonly number[],
  gap = 2,
  flips: readonly boolean[] = [],
  pin = 24
): boolean[] {
  const order = boxes
    .map((box, i) => ({
      box: { ...box, y: box.y - (rise[i] ?? 0) },
      natural: box.y,
      i,
    }))
    .sort((a, b) => b.natural - a.natural);
  const shown: LabelBox[] = [];
  const terse = boxes.map(() => false);
  for (const { box, i } of order) {
    const covers = shown.some(
      (p) =>
        box.x < p.x + p.w &&
        p.x < box.x + box.w &&
        box.y < p.y + p.h + gap &&
        p.y < box.y + box.h + gap
    );
    if (covers) terse[i] = true;
    else shown.push(box);
  }
  const risen = boxes.map((box, i) => ({ ...box, y: box.y - (rise[i] ?? 0) }));
  const discs = risen.flatMap((box, j) =>
    terse[j]
      ? [{ ...box, x: flips[j] ? box.x + box.w - pin : box.x, w: pin, j }]
      : []
  );
  risen.forEach((box, i) => {
    if (terse[i]) return;
    terse[i] = discs.some(
      (d) =>
        d.j !== i &&
        box.x < d.x + d.w &&
        d.x < box.x + box.w &&
        box.y < d.y + d.h &&
        d.y < box.y + box.h
    );
  });
  return terse;
}

/** A pin before placement: its head's natural top left on the stage, and its label's width. */
export type PinAnchor = {
  x: number;
  y: number;
  /** The head and, where it shows, the name: 24px for a number alone. */
  w: number;
  /** Its piece is lifted (pointed at, focused or the page's own). */
  on: boolean;
};

export type PlacedPin = {
  x: number;
  y: number;
  rise: number;
  flip: boolean;
  on: boolean;
  terse: boolean;
};

/**
 * Places the pins on a `width`-wide stage: a name that would run off the
 * right edge is set to the pin's left, labels that would overlap climb
 * (`stackLabels`, no higher than `floor`), and names the climb could not
 * clear show their number alone (`terseLabels`). A lifted piece always
 * keeps its name. The scene and the poster both place pins with this.
 */
export function placePins(
  anchors: readonly PinAnchor[],
  width: number,
  floor = 0,
  head = 24
): PlacedPin[] {
  const flips = anchors.map((a) => a.x + a.w > width - 4);
  const boxes = anchors.map((a, i) => ({
    x: flips[i] ? a.x + head - a.w : a.x,
    y: a.y,
    w: a.w,
    h: head,
  }));
  const rise = stackLabels(boxes, 2, floor);
  const terse = terseLabels(boxes, rise, 2, flips, head);
  return anchors.map((a, i) => ({
    x: a.x,
    y: a.y,
    rise: rise[i] ?? 0,
    flip: flips[i] ?? false,
    on: a.on,
    terse: !a.on && (terse[i] ?? false),
  }));
}

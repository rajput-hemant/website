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
  /** The head's left edge, after any sideways lead. */
  x: number;
  y: number;
  rise: number;
  /** How far the head was led sideways off its roof point, px; the stem slants back to it. */
  lead: number;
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
  const leads = spreadPins(anchors, width, head);
  const led = anchors.map((a, i) => ({ ...a, x: a.x + (leads[i] ?? 0) }));
  const flips = led.map((a) => a.x + a.w > width - 4);
  const boxes = led.map((a, i) => ({
    x: flips[i] ? a.x + head - a.w : a.x,
    y: a.y,
    w: a.w,
    h: head,
  }));
  const rise = stackLabels(boxes, 2, floor);
  const terse = terseLabels(boxes, rise, 2, flips, head);
  // A name that lands on any other pin's head shows its number alone.
  const discs = boxes.map((box, i) => ({
    x: flips[i] ? box.x + box.w - head : box.x,
    y: box.y - (rise[i] ?? 0),
  }));
  boxes.forEach((box, i) => {
    if (terse[i] || box.w <= head) return;
    const y = box.y - (rise[i] ?? 0);
    terse[i] = discs.some(
      (d, j) =>
        j !== i &&
        box.x < d.x + head &&
        d.x < box.x + box.w &&
        y < d.y + head &&
        d.y < y + head
    );
  });
  return led.map((a, i) => ({
    x: a.x,
    y: a.y,
    rise: rise[i] ?? 0,
    lead: leads[i] ?? 0,
    flip: flips[i] ?? false,
    on: a.on,
    terse: !a.on && (terse[i] ?? false),
  }));
}

/** The sideways leads a head may take before it climbs, px: none first, then out either way. */
const LEADS = [0, 14, -14, 28, -28, 36, -36];

/**
 * Spreads crowded pin heads sideways before any climbs: working from the
 * nearest piece (lowest on screen) up, a head that would sit within
 * `space` of one already placed is led a little left or right (the first
 * of {@link LEADS} that clears, staying on the stage), and its stem slants
 * back to its roof. A head that no lead clears stays put and climbs.
 * Returns each pin's lead, in order.
 */
export function spreadPins(
  anchors: readonly Pick<PinAnchor, "x" | "y">[],
  width: number,
  head = 24,
  space = 28
): number[] {
  const order = anchors.map((a, i) => ({ a, i })).sort((p, q) => q.a.y - p.a.y);
  const placed: { x: number; y: number }[] = [];
  const leads = anchors.map(() => 0);
  for (const { a, i } of order) {
    const clear = (x: number) =>
      x >= 0 &&
      x + head <= width &&
      placed.every(
        (p) => Math.abs(p.x - x) >= space || Math.abs(p.y - a.y) >= head + 2
      );
    const lead = LEADS.find((d) => clear(a.x + d)) ?? 0;
    leads[i] = lead;
    placed.push({ x: a.x + lead, y: a.y });
  }
  return leads;
}

/**
 * A stem from under a head at (`x`, `y - rise`) back down to its roof
 * point, `lead` px to the head's left of it when led sideways: a 1px line
 * hung from its top, `stem` long before any rise, turned to slant.
 */
export function stemStyle(
  x: number,
  y: number,
  rise: number,
  lead: number,
  stem = 14
) {
  const down = stem + rise;
  const length = Math.hypot(lead, down);
  const turn = Math.atan2(lead, down);
  return {
    transform: `translate(${x.toFixed(1)}px, ${(y - rise).toFixed(1)}px) rotate(${turn.toFixed(4)}rad)`,
    height: `${length.toFixed(1)}px`,
  };
}

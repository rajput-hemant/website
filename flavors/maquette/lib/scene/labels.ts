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
        if (across && over) {
          y = p.y - box.h - gap;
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
 */
export function terseLabels(
  boxes: readonly LabelBox[],
  rise: readonly number[],
  gap = 2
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
  return terse;
}

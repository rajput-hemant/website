/**
 * The focus scale engraved on a lens barrel, in metres, nearest first: the
 * marks a 50mm standard lens carries, ending at infinity.
 */
const SCALE = [
  "0.45",
  "0.5",
  "0.6",
  "0.7",
  "0.8",
  "1",
  "1.2",
  "1.5",
  "2",
  "3",
  "5",
  "10",
  "∞",
];

/**
 * `count` marks from the scale for `count` plates, spread evenly from the
 * nearest mark to infinity, so the last plate always sits at infinity and
 * no mark repeats. More plates than marks continue past infinity as blanks.
 */
export function focusDistances(count: number): string[] {
  if (count <= 0) return [];
  if (count === 1) return ["∞"];
  const marks = Math.min(count, SCALE.length);
  const picked = Array.from({ length: marks }, (_, i) => {
    const at = Math.round((i * (SCALE.length - 1)) / (marks - 1));
    return SCALE[at] ?? "∞";
  });
  for (let i = marks; i < count; i++) picked.push(`∞+${i - marks + 1}`);
  return picked;
}

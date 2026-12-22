/**
 * The hung register: every role on a cascade, as a mobile hangs, newest at
 * the top. Each arm carries one role at one end and every older role at
 * the other, and its pivot sits where the two balance, weight being months
 * in the role: a * months = b * (months of everything below), so a long
 * career below hangs close to the pivot and the role swings far out.
 *
 * Positions are percentages of the register's width. `side` alternates on
 * wide screens; on narrow ones (`sides: "left"`) every role hangs left and
 * the cascade climbs down a wire on the right.
 */
export type Hung = {
  /** Where the wire from above meets this arm. */
  pivot: number;
  /** Arm length toward the role and toward the rest. */
  a: number;
  b: number;
  side: -1 | 1;
  /** Where the role hangs from, and where the rest hangs from. */
  role: number;
  rest: number;
};

const EDGE = 6;

export function hangRegister(
  months: readonly number[],
  options: { sides: "alternate" | "left"; start: number; reach: number }
): Hung[] {
  const weights = months.map((m) => Math.max(1, m));
  const below = weights.map((_, i) =>
    weights.slice(i + 1).reduce((sum, w) => sum + w, 0)
  );
  const out: Hung[] = [];
  let x = options.start;
  weights.forEach((w, i) => {
    const side: -1 | 1 = options.sides === "left" ? -1 : i % 2 === 0 ? -1 : 1;
    const rest = below[i] ?? 0;
    if (rest === 0) {
      out.push({ pivot: x, a: 0, b: 0, side, role: x, rest: x });
      return;
    }
    // a / b = rest / w; the arm is `reach` long unless an end would leave.
    let a = (options.reach * rest) / (w + rest);
    let b = (options.reach * w) / (w + rest);
    const roomA = side < 0 ? x - EDGE : 100 - EDGE - x;
    const roomB = side < 0 ? 100 - EDGE - x : x - EDGE;
    const k = Math.min(1, roomA / Math.max(1e-6, a), roomB / Math.max(1e-6, b));
    a *= Math.max(0, k);
    b *= Math.max(0, k);
    const role = x + side * a;
    const restAt = x - side * b;
    out.push({ pivot: x, a, b, side, role, rest: restAt });
    x = restAt;
  });
  return out;
}

import { BAND } from "./field";
import { groundAt, project, type Frame, type Shape } from "./frame";
import { hashString, sequence } from "./hash";
import { meanRadius, type Stone } from "./stones";

/**
 * Odd groups, largest first, each smaller than the last where the count
 * allows: nine stones set as five, three and one. Catalogue order fills
 * them, so the first projects make the main group.
 */
export function groupSizes(count: number): number[] {
  if (count <= 0) return [];
  if (count <= 3) return [count];
  const sizes: number[] = [];
  let left = count;
  let cap = Math.min(5, largestOdd(Math.ceil(count * 0.56)));
  while (left > 0) {
    const size = Math.max(1, Math.min(cap, largestOdd(left)));
    sizes.push(size);
    left -= size;
    // Smaller each time, but never below three while three are left.
    cap = left >= 3 ? Math.max(3, size - 2) : 1;
  }
  return sizes;
}

const largestOdd = (n: number) => (n % 2 === 1 ? n : Math.max(1, n - 1));

/**
 * Where each group's main stone sits on the plate, 0..1 across and down.
 * The first three make a scalene triangle, heavy left of centre, so the
 * plate is balanced without being symmetric; later groups take the corners
 * the first ones leave empty.
 */
const ANCHORS: Record<Shape, readonly (readonly [number, number])[]> = {
  wide: [
    [0.35, 0.6],
    [0.73, 0.4],
    [0.58, 0.82],
    [0.14, 0.4],
    [0.88, 0.68],
    [0.47, 0.36],
  ],
  tall: [
    [0.38, 0.5],
    [0.7, 0.3],
    [0.64, 0.79],
    [0.2, 0.24],
    [0.2, 0.74],
    [0.82, 0.55],
  ],
};

/** The plate's usable rectangle: margins kept free of stones. */
const SAFE: Record<Shape, { x: [number, number]; y: [number, number] }> = {
  wide: { x: [0.1, 0.9], y: [0.3, 0.8] },
  tall: { x: [0.16, 0.84], y: [0.2, 0.8] },
};

export type Placed = Stone & {
  x: number;
  z: number;
  group: number;
};

/**
 * Sets every stone on the gravel. Each group's largest stone takes its
 * anchor; the rest gather round it on a turning spiral, close enough to
 * read as one group. A few rounds of relaxation keep stones from touching
 * and groups from crowding, and pull anything that strays off the plate
 * back in. Deterministic: the same projects always make the same garden.
 */
export function placeStones(stones: readonly Stone[], frame: Frame): Placed[] {
  const sizes = groupSizes(stones.length);
  const anchors = ANCHORS[frame.shape];
  const seed = hashString(stones.map((s) => s.slug).join("|"));
  const next = sequence(seed);
  const placed: Placed[] = [];
  const ground: [number, number] = [0, 0];

  let cursor = 0;
  sizes.forEach((size, g) => {
    const members = stones.slice(cursor, cursor + size);
    cursor += size;
    const anchor = anchors[g % anchors.length] ?? [0.5, 0.5];
    const jx = (next() - 0.5) * 0.04;
    const jy = (next() - 0.5) * 0.04;
    const hit = groundAt(frame, anchor[0] + jx, anchor[1] + jy, ground);
    const ax = hit ? hit[0] : 0;
    const az = hit ? hit[1] : 0;
    // The largest member sits at the anchor.
    const order = [...members].sort((a, b) => meanRadius(b) - meanRadius(a));
    const main = order[0];
    if (!main) return;
    placed.push({ ...main, x: ax, z: az, group: g });
    let turn = next() * Math.PI * 2;
    order.slice(1).forEach((stone, k) => {
      turn += 2.2 + next() * 0.9;
      const reach =
        meanRadius(main) * (1 + k * 0.18) +
        meanRadius(stone) +
        0.035 +
        next() * 0.06;
      placed.push({
        ...stone,
        x: ax + Math.cos(turn) * reach,
        z: az + Math.sin(turn) * reach * 0.8,
        group: g,
      });
    });
  });

  relax(placed, frame);
  return placed.sort((a, b) => a.index - b.index);
}

function relax(placed: Placed[], frame: Frame) {
  const safe = SAFE[frame.shape];
  const ground: [number, number] = [0, 0];
  for (let round = 0; round <= 60; round++) {
    const last = round === 60;
    for (let i = 0; i < placed.length && !last; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i];
        const b = placed[j];
        if (!a || !b) continue;
        const same = a.group === b.group;
        const want =
          Math.max(a.rx, a.rz) +
          Math.max(b.rx, b.rz) +
          (same ? 0.04 : BAND * 2.4);
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz) || 1e-3;
        if (dist >= want) continue;
        const push = (want - dist) / 2;
        const ux = dx / dist;
        const uz = dz / dist;
        a.x -= ux * push;
        a.z -= uz * push;
        b.x += ux * push;
        b.z += uz * push;
      }
    }
    for (const s of placed) {
      const at = project(frame, [s.x, 0, s.z]);
      const cx = Math.min(safe.x[1], Math.max(safe.x[0], at.x));
      const cy = Math.min(safe.y[1], Math.max(safe.y[0], at.y));
      if (cx === at.x && cy === at.y) continue;
      const hit = groundAt(frame, cx, cy, ground);
      if (!hit) continue;
      // Halfway each round, so groups ease in; all the way on the last.
      const k = last ? 1 : 0.5;
      s.x += (hit[0] - s.x) * k;
      s.z += (hit[1] - s.z) * k;
    }
  }
}

const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five"];

/** The groups in words, largest first: "five, three and one". */
export function groupsInWords(count: number): string {
  const words = groupSizes(count).map((n) => NUMBER_WORDS[n] ?? String(n));
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1) ?? ""}`;
}

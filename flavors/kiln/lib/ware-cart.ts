import type { Question } from "@/lib/data/types";

import { hash } from "./vessel/random";

/**
 * The ware cart on Ask: the leaf's entries stand on a cart as pots, the
 * newest first, each shaped by its own entry (its slug picks the form, its
 * length the height) and fired by its state: bisque while it waits for
 * the maker's answer, glazed once the maker has answered under it. At the
 * head of the cart stands the visitor's own pot, on the wheel, which
 * rises as their entry is written in the book. Every figure here is read
 * from the entries or the form's own limits.
 */

export type PotShape = {
  /** 0 to 2: tea bowl, jar, bottle. */
  family: number;
  /** 0 to 1: how tall the pot stands, from the entry's length. */
  height: number;
  /** 0 to 1: how wide it is, from its slug. */
  width: number;
};

export type WareEntry = {
  slug: string;
  number: number;
  author: string;
  at: string;
  answered: boolean;
  /** Published replies under the entry, the maker's and visitors'. */
  replies: number;
  body: string;
  shape: PotShape;
};

/** Whether the maker has answered an entry: a published reply by the owner under it. */
export const isAnswered = (thread: Pick<Question, "replies">): boolean =>
  thread.replies.some((reply) => reply.by === "owner");

/** A pot's form for an entry: the slug picks the family and width, the entry's length its height. */
export function potShape(slug: string, length: number): PotShape {
  const h = hash(slug);
  const span = Math.min(1, Math.max(0, Math.log10(Math.max(1, length)) / 3));
  return {
    family: h % 3,
    height: 0.15 + span * 0.85,
    width: ((h >>> 8) % 1000) / 999,
  };
}

/** The leaf's entries as pots, numbered down from `total` as the feed numbers them. */
export function wareEntries(
  items: readonly Question[],
  total: number,
  names: { owner: string; visitor: (name?: string) => string }
): WareEntry[] {
  return items.map((item, i) => ({
    slug: item.slug,
    number: Math.max(1, total - i),
    author: item.by === "owner" ? names.owner : names.visitor(item.authorName),
    at: item.publishedAt ?? item.submittedAt,
    answered: isAnswered(item),
    replies: item.replies.length,
    body: item.body,
    shape: potShape(item.slug, item.body.trim().length),
  }));
}

/** The pot's box: 64 wide, the foot on y = 82. */
export const POT_W = 64;
export const POT_FOOT = 82;
const AXIS = POT_W / 2;

/** Each family's half profile, foot to lip, as (radius, height) fractions. */
const PROFILES: readonly (readonly (readonly [number, number])[])[] = [
  // A tea bowl: a short foot, the wall flaring to the lip.
  [
    [0.5, 0],
    [0.56, 0.06],
    [0.84, 0.45],
    [1, 1],
  ],
  // A jar: a round belly, a short neck, a turned-out lip.
  [
    [0.55, 0],
    [0.86, 0.16],
    [1, 0.5],
    [0.74, 0.84],
    [0.6, 0.92],
    [0.68, 1],
  ],
  // A bottle: a full shoulder narrowing to a slim neck.
  [
    [0.62, 0],
    [0.98, 0.26],
    [0.86, 0.56],
    [0.42, 0.8],
    [0.36, 0.94],
    [0.44, 1],
  ],
];

const f = (n: number) => Number(n.toFixed(1));

/** The pot's height and widest radius in its box. */
export function potSize(shape: PotShape): { height: number; radius: number } {
  const family = PROFILES[shape.family] ? shape.family : 0;
  const low = family === 0;
  return {
    height: (low ? 26 : 34) + shape.height * (low ? 24 : 40),
    radius: (low ? 18 : 14) + shape.width * (low ? 10 : 9),
  };
}

/**
 * The pot's silhouette (mirrored about its axis, the foot on `POT_FOOT`)
 * and its mouth: the lip's centre height and half width.
 */
export function potPath(shape: PotShape): {
  body: string;
  lip: { y: number; rx: number };
} {
  const profile = PROFILES[shape.family] ?? PROFILES[0] ?? [];
  const { height, radius } = potSize(shape);
  const pts = profile.map(([r, y]): readonly [number, number] => [
    r * radius,
    POT_FOOT - y * height,
  ]);
  const side = (sign: 1 | -1, list: readonly (readonly [number, number])[]) => {
    const at = (p: readonly [number, number]) =>
      `${f(AXIS + sign * p[0])} ${f(p[1])}`;
    const parts: string[] = [];
    for (let i = 1; i < list.length; i++) {
      const p = list[i];
      const next = list[i + 1];
      if (!p) continue;
      if (next) {
        const mid: [number, number] = [
          (p[0] + next[0]) / 2,
          (p[1] + next[1]) / 2,
        ];
        parts.push(`Q ${at(p)} ${at(mid)}`);
      } else {
        parts.push(`L ${at(p)}`);
      }
    }
    return parts.join(" ");
  };
  const first = pts[0] ?? [radius * 0.5, POT_FOOT];
  const last = pts.at(-1) ?? [radius, POT_FOOT - height];
  const up = side(1, pts);
  const down = side(-1, [...pts].reverse());
  const body = `M ${f(AXIS - first[0])} ${f(first[1])} L ${f(AXIS + first[0])} ${f(first[1])} ${up} L ${f(AXIS - last[0])} ${f(last[1])} ${down} Z`;
  return { body, lip: { y: f(last[1]), rx: f(last[0]) } };
}

/**
 * 0 to 1: how far the visitor's pot has risen for a draft of `length`
 * characters. Under the form's minimum it is still a lump (up to 0.2);
 * from there the wall climbs, quickly at first, to full height at the
 * maximum.
 */
export function draftRise(length: number, min: number, max: number): number {
  const n = Math.max(0, length);
  if (n === 0) return 0;
  if (n < min) return (0.2 * n) / Math.max(1, min);
  const t = Math.min(1, (n - min) / Math.max(1, max - min));
  return 0.32 + 0.68 * Math.sqrt(t);
}

const chars = (n: number) => `${n} ${n === 1 ? "character" : "characters"}`;

/** What the visitor's pot says about the draft, against the form's own limits. */
export function sayDraft(length: number, min: number, max: number): string {
  if (length <= 0) {
    return "Nothing written yet: a lump of clay on the wheel. Write in the book and it rises.";
  }
  if (length < min) {
    return `${chars(length)}: ${chars(min - length)} more and it stands.`;
  }
  if (length > max) {
    return `${chars(length)}: ${chars(length - max)} too many to fire. Trim it to ${max}.`;
  }
  return `${chars(length)}: it stands, with room for ${max - length} more.`;
}

/** How the cart's pots split between glazed (answered) and bisque (waiting). */
export function sayCart(entries: readonly WareEntry[], total: number): string {
  if (entries.length === 0) {
    return "No entries on the cart yet. The first could be yours.";
  }
  const glazed = entries.filter((entry) => entry.answered).length;
  const bisque = entries.length - glazed;
  const shown =
    entries.length === total
      ? `${total} ${total === 1 ? "entry" : "entries"} on the cart`
      : `The latest ${entries.length} of ${total} entries on the cart`;
  return `${shown}: ${glazed} glazed, answered; ${bisque} still bisque, waiting.`;
}

/** The pot Home or End goes to; null for any other key (the radios answer the arrows). */
export function potByKey(key: string, n: number): number | null {
  if (n <= 0) return null;
  if (key === "Home") return 0;
  if (key === "End") return n - 1;
  return null;
}

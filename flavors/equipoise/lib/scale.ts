import type { Question } from "@/lib/data/types";

/**
 * The correspondence desk's beam balance (Ask). Every letter is a weight
 * on the left pan and every answer a weight on the right, and the beam
 * tips the way a real one does: the pans hang from knife edges in line
 * with the pivot, and the beam's own weight, hung below the pivot, rights
 * it. So the tip is atan(w x (letters - answers) / (beam x depth)): the
 * more letters wait for an answer, the further it leans, and once every
 * letter has its answer it hangs level.
 */

/** One letter or one answer, as a share of the beam's righting moment. */
export const WEIGHT = 0.12;
/** The beam's righting moment (its weight times how far below the pivot it hangs). */
export const RIGHTING = 1;
/** The beam meets its stops here, in radians (about 20 degrees). */
export const TIP_LIMIT = 0.35;
/** The most weights drawn on a pan; beyond, the pan says how many. */
export const DRAWN = 12;

export type Correspondence = {
  /** Opening letters and visitors' follow-ups. */
  letters: number;
  /** The owner's answers. */
  answers: number;
};

/** Counts the weights on each pan from the published letters. */
export function correspondence(questions: readonly Question[]): Correspondence {
  let letters = 0;
  let answers = 0;
  for (const question of questions) {
    letters += 1;
    for (const reply of question.replies) {
      if (reply.by === "owner") answers += 1;
      else letters += 1;
    }
  }
  return { letters, answers };
}

/**
 * The beam's tip in radians at rest, positive when the letters' pan is
 * down. `draft` is a letter still being written, as a share of one letter.
 */
export function tip(letters: number, answers: number, draft = 0): number {
  const left = Math.max(0, letters) + Math.min(1, Math.max(0, draft));
  const right = Math.max(0, answers);
  const angle = Math.atan((WEIGHT * (left - right)) / RIGHTING);
  return Math.min(TIP_LIMIT, Math.max(-TIP_LIMIT, angle));
}

/**
 * How much a draft weighs: nothing when empty, a whole letter once it is
 * long enough to send (`min` characters, trimmed), in between as it grows.
 */
export function draftWeight(text: string, min: number): number {
  const length = text.trim().length;
  if (length === 0) return 0;
  return Math.min(1, length / Math.max(1, min));
}

/** The wall label's sentence for the balance, from the counts alone. */
export function readScale({ letters, answers }: Correspondence): string {
  const l = `${letters} ${letters === 1 ? "letter" : "letters"}`;
  const a = `${answers} ${answers === 1 ? "answer" : "answers"}`;
  if (letters === 0 && answers === 0) {
    return "No letters yet: both pans are empty and the beam hangs level. Yours would be the first weight.";
  }
  if (letters === answers) {
    return `${l}, ${a}: every weight has its counterweight, and the beam hangs level.`;
  }
  return letters > answers
    ? `${l}, ${a}: the beam leans toward the letters still waiting.`
    : `${l}, ${a}: the answers outweigh the letters.`;
}

/**
 * Where the weights sit on a pan: a pyramid of discs, widest row at the
 * bottom, up to `DRAWN`. Positions are in disc diameters from the pan's
 * centre (x) and up from its floor (y).
 */
export function stack(count: number): { x: number; y: number }[] {
  const n = Math.min(DRAWN, Math.max(0, Math.floor(count)));
  const out: { x: number; y: number }[] = [];
  let row = 0;
  let width = 5;
  let left = n;
  while (left > 0) {
    const inRow = Math.min(width, left);
    for (let i = 0; i < inRow; i += 1) {
      out.push({ x: i - (inRow - 1) / 2, y: row });
    }
    left -= inRow;
    row += 1;
    width = Math.max(1, width - 1);
  }
  return out;
}

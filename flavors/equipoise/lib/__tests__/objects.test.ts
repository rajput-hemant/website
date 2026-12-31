import { describe, expect, it } from "vitest";

import type { Question } from "@/lib/data/types";

import {
  chimeState,
  crossed,
  LONGEST,
  NOTES,
  PITCH,
  rest,
  SHORTEST,
  stepChime,
  strike,
  tubes,
} from "../chime";
import { armPoints, moment, readRocker, rocker } from "../rocker";
import {
  correspondence,
  draftWeight,
  DRAWN,
  readScale,
  stack,
  tip,
  TIP_LIMIT,
} from "../scale";
import {
  makeSwing,
  MAX_STEPS,
  settle,
  STEP,
  stepsFor,
  stepSwing,
} from "../swing";

/** Steps a swing until it settles; returns the seconds it took (or Infinity). */
function untilStill(step: () => boolean, most = 60): number {
  for (let i = 0; i < most / STEP; i += 1) {
    if (!step()) return i * STEP;
  }
  return Infinity;
}

describe("swing", () => {
  it("rings out and snaps exactly to rest within ten seconds", () => {
    const s = makeSwing({ rest: 0.1, omega: 4, zeta: 0.15 });
    s.velocity = 2;
    const t = untilStill(() => {
      stepSwing(s);
      return !settle(s);
    });
    expect(t).toBeLessThan(10);
    expect(s.angle).toBe(0.1);
    expect(s.velocity).toBe(0);
  });

  it("swings through rest before it settles (it is not overdamped)", () => {
    const s = makeSwing({ omega: 4, zeta: 0.15 });
    s.velocity = 1.5;
    let crossings = 0;
    let prev = s.angle;
    for (let i = 0; i < 600; i += 1) {
      stepSwing(s);
      if (prev > 0 && s.angle <= 0) crossings += 1;
      prev = s.angle;
    }
    expect(crossings).toBeGreaterThanOrEqual(2);
  });

  it("follows the hand while held and never settles there", () => {
    const s = makeSwing({ omega: 4, zeta: 0.15 });
    s.hold = 0.3;
    for (let i = 0; i < 240; i += 1) stepSwing(s);
    expect(s.angle).toBeCloseTo(0.3, 2);
    expect(settle(s)).toBe(false);
  });

  it("stops at its limit", () => {
    const s = makeSwing({ omega: 1, zeta: 0.01, limit: 0.2 });
    s.velocity = 50;
    for (let i = 0; i < 10; i += 1) stepSwing(s);
    expect(Math.abs(s.angle)).toBeLessThanOrEqual(0.2);
  });

  it("buys whole steps per frame, at most eight, carrying the rest", () => {
    const frame = stepsFor(0, 1 / 60);
    expect(frame.steps).toBe(2);
    expect(frame.carry).toBeCloseTo(0, 9);
    expect(stepsFor(0, 1).steps).toBe(MAX_STEPS);
    expect(stepsFor(0, 1).carry).toBe(0);
    const a = stepsFor(0, STEP * 1.5);
    expect(a.steps).toBe(1);
    expect(stepsFor(a.carry, STEP * 0.5).steps).toBe(1);
    expect(stepsFor(0, -1).steps).toBe(0);
  });
});

const question = (replies: ("owner" | "visitor")[]): Question => ({
  id: String(Math.random()),
  slug: "q",
  by: "visitor",
  body: "Hello?",
  status: "published",
  replies: replies.map((by, i) => ({
    key: String(i),
    by,
    body: "Hi",
    createdAt: "2026-01-01",
    status: "published",
  })),
  submittedAt: "2026-01-01",
  lastActivityAt: "2026-01-01",
});

describe("the desk balance", () => {
  it("counts letters and follow-ups against the owner's answers", () => {
    expect(correspondence([])).toEqual({ letters: 0, answers: 0 });
    expect(
      correspondence([
        question(["owner"]),
        question(["owner", "visitor", "owner"]),
        question([]),
      ])
    ).toEqual({ letters: 4, answers: 3 });
  });

  it("hangs level when every letter has its answer, and leans toward what waits", () => {
    expect(tip(0, 0)).toBe(0);
    expect(tip(5, 5)).toBe(0);
    expect(tip(3, 1)).toBeGreaterThan(0);
    expect(tip(1, 3)).toBeLessThan(0);
    expect(tip(4, 1)).toBeGreaterThan(tip(2, 1));
    expect(tip(1000, 0)).toBe(TIP_LIMIT);
    expect(tip(0, 1000)).toBe(-TIP_LIMIT);
  });

  it("weighs a draft as a share of a letter, whole once it can be sent", () => {
    expect(draftWeight("   ", 10)).toBe(0);
    expect(draftWeight("hello", 10)).toBe(0.5);
    expect(draftWeight("a long enough letter", 10)).toBe(1);
    expect(tip(0, 0, 1)).toBeCloseTo(tip(1, 0), 9);
    expect(tip(0, 0, 5)).toBe(tip(1, 0));
  });

  it("says what the beam does, from the counts alone", () => {
    expect(readScale({ letters: 0, answers: 0 })).toMatch(/No letters yet/);
    expect(readScale({ letters: 1, answers: 1 })).toMatch(
      /^1 letter, 1 answer:.*level/
    );
    expect(readScale({ letters: 3, answers: 1 })).toMatch(
      /leans toward the letters/
    );
    expect(readScale({ letters: 1, answers: 2 })).toMatch(/answers outweigh/);
  });

  it("stacks at most twelve weights in a pyramid, widest at the bottom", () => {
    expect(stack(0)).toEqual([]);
    expect(stack(3).every((d) => d.y === 0)).toBe(true);
    expect(stack(7).filter((d) => d.y === 1)).toHaveLength(2);
    expect(stack(500)).toHaveLength(DRAWN);
    const row0 = stack(5).map((d) => d.x);
    expect(row0.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 9);
  });
});

describe("the balance toy", () => {
  const cases = [
    [],
    ["A"],
    ["A", "B"],
    ["WebGL", "GLSL", "Typography"],
    ["a", "b", "c", "d", "e"],
    Array.from({ length: 9 }, (_, i) => `t${i}`),
  ];

  it.each(cases)("balances on its point and rights itself (%j)", (...tags) => {
    const r = rocker(tags);
    expect(moment(r)).toBeCloseTo(0, 9);
    expect(r.depth).toBeGreaterThan(0);
    expect(r.omega).toBeGreaterThanOrEqual(1.6);
    expect(r.omega).toBeLessThanOrEqual(4);
    expect(r.weights.length).toBe(Math.max(1, tags.length));
    for (const w of r.weights) expect(w.y).toBeGreaterThan(0);
  });

  it("shares the tags out in the study's order, further out on the lighter side", () => {
    const r = rocker(["WebGL", "GLSL", "Typography"]);
    expect(r.weights.filter((w) => w.side === -1).map((w) => w.tag)).toEqual([
      "WebGL",
      "Typography",
    ]);
    const right = r.weights.filter((w) => w.side === 1);
    expect(right.map((w) => w.tag)).toEqual(["GLSL"]);
    expect(right[0]?.x).toBeCloseTo(1.5, 9);
  });

  it("draws each arm from the point out to its farthest weight", () => {
    const r = rocker(["WebGL", "GLSL", "Typography"]);
    const left = armPoints(r, -1);
    expect(left[0]).toEqual({ x: -0, y: 0 });
    expect(left.at(-1)?.x).toBeCloseTo(-1, 9);
    expect(armPoints(rocker(["solo"]), 1)).toEqual([]);
  });

  it("says how it balances from its tags", () => {
    expect(readRocker(rocker([]))).toMatch(/No tags/);
    expect(readRocker(rocker(["Solo"]))).toMatch(/^Solo hangs on the keel/);
    expect(readRocker(rocker(["WebGL", "GLSL", "Typography"]))).toBe(
      "WebGL and Typography ride the left arm, GLSL the right, set further out so the two sides weigh the same about the point. It stands level and rocks back upright."
    );
    expect(readRocker(rocker(["A", "B"]))).toMatch(
      /A rides the left arm, B the right, spaced the same/
    );
  });
});

describe("the wind chime", () => {
  const lines = [
    "One two three",
    "One two three four five six seven",
    "One two three four five",
  ];

  it("cuts each tube to its line, longer lines longer and lower", () => {
    const list = tubes(lines);
    expect(list.map((t) => t.length)).toEqual([
      SHORTEST,
      LONGEST,
      expect.any(Number),
    ]);
    expect(list[2]?.length).toBeGreaterThan(SHORTEST);
    expect(list[2]?.length).toBeLessThan(LONGEST);
    expect(list[0]?.detune).toBeCloseTo(0, 9);
    expect(list[1]?.detune).toBeLessThan(list[2]?.detune ?? 0);
    // The engine's ratio: 1 for the shortest, a quarter (two octaves down) for one twice as long.
    expect(list[0]?.ratio).toBeCloseTo(1, 9);
    expect(list[1]?.ratio).toBeCloseTo((SHORTEST / LONGEST) ** 2, 9);
    list.forEach((t) => expect(t.ratio).toBeCloseTo(2 ** (t.detune / 1200), 9));
    expect(list.map((t) => t.x)).toEqual([0, PITCH, 2 * PITCH]);
    expect(tubes([])).toEqual([]);
  });

  it("cuts every tube to a note of one pentatonic scale, two steps from its neighbour's", () => {
    const steps = new Set(NOTES);
    // The scale: root, sixth, fifth, third, second, down two octaves.
    expect([...NOTES].slice(0, 6)).toEqual([0, -300, -500, -800, -1000, -1200]);
    const many = tubes([
      "a",
      "a b c d e f g h i j",
      "a b c d e f g h i",
      "a b",
      "a b",
      "a b c d e",
      "a b c d e f g h i j",
    ]);
    many.forEach((t) => {
      expect(steps.has(t.detune)).toBe(true);
      // The tube is cut to its note: length and pitch agree.
      expect((SHORTEST / t.length) ** 2).toBeCloseTo(t.ratio, 9);
    });
    // Neighbours are two steps of the scale apart at least: a third or a
    // fourth, never the same note or a second.
    for (let i = 1; i < many.length; i += 1) {
      const a = NOTES.indexOf(many[i]?.detune ?? 1);
      const b = NOTES.indexOf(many[i - 1]?.detune ?? 1);
      expect(Math.abs(a - b)).toBeGreaterThanOrEqual(2);
      expect(
        Math.abs((many[i]?.detune ?? 0) - (many[i - 1]?.detune ?? 0))
      ).toBeGreaterThanOrEqual(400);
    }
    // Equal lines side by side still ring two notes, a major third apart.
    const same = tubes(["same", "same"]);
    expect(same[0]?.length).toBe(LONGEST);
    expect(same[1]?.detune).toBe(-2000);
  });

  it("a hard strike knocks the neighbour, which rings, and then the row comes to rest", () => {
    const state = chimeState(tubes(lines));
    expect(strike(state, 0, 1, 1)).toEqual({
      index: 0,
      strength: 1,
      knock: false,
    });
    const rang = new Set<number>();
    const t = untilStill(() => {
      const step = stepChime(state);
      for (const r of step.rings) {
        rang.add(r.index);
        // A tube a neighbour sets ringing is a knock, not a strike.
        expect(r.knock).toBe(true);
      }
      return step.moving;
    });
    expect(rang.has(1)).toBe(true);
    expect(t).toBeLessThan(10);
    expect(state.swings.every((s) => s.angle === 0 && s.velocity === 0)).toBe(
      true
    );
  });

  it("a gentle strike rings only its own tube", () => {
    const state = chimeState(tubes(lines));
    strike(state, 1, 1, 0.2);
    const rang: number[] = [];
    untilStill(() => {
      const step = stepChime(state);
      rang.push(...step.rings.map((r) => r.index));
      return step.moving;
    });
    expect(rang).toEqual([]);
  });

  it("does not ring the same tube twice in a tenth of a second", () => {
    const state = chimeState(tubes(lines));
    expect(strike(state, 0, 1, 1)).not.toBeNull();
    expect(strike(state, 0, 1, 1)).toBeNull();
    expect(strike(state, 9, 1, 1)).toBeNull();
  });

  it("rings again at once after a rest, with no step between", () => {
    const state = chimeState(tubes(lines));
    expect(strike(state, 0, 1, 1)).not.toBeNull();
    rest(state);
    expect(state.swings.every((s) => s.velocity === 0)).toBe(true);
    expect(strike(state, 0, 1, 1)).not.toBeNull();
  });

  it("finds the tubes a stroke crossed, and its direction", () => {
    const state = chimeState(tubes(lines));
    expect(crossed(state, -5, 5, 20)).toEqual([{ index: 0, dir: 1 }]);
    expect(crossed(state, PITCH + 5, PITCH - 5, 20)).toEqual([
      { index: 1, dir: -1 },
    ]);
    expect(crossed(state, -5, 5, -10)).toEqual([]);
    expect(crossed(state, 5, 10, 20)).toEqual([]);
    expect(crossed(state, 3, 3, 20)).toEqual([]);
  });

  it("one fast stroke over several tubes strikes each, in the order met", () => {
    const state = chimeState(tubes(lines));
    expect(crossed(state, -5, 2 * PITCH + 5, 20).map((h) => h.index)).toEqual([
      0, 1, 2,
    ]);
    expect(crossed(state, 2 * PITCH + 5, -5, 20).map((h) => h.index)).toEqual([
      2, 1, 0,
    ]);
  });
});

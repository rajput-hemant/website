import { fillFor } from "@/flavors/benchlight/lib/neon/sign";
import {
  answered,
  lineReading,
  loadHint,
  loadOf,
  loadReading,
  needleAngle,
  spikeLine,
  SWEEP,
} from "@/flavors/benchlight/lib/panel";
import {
  circuitLine,
  rackHalves,
  rackOf,
  stickLength,
  stockKey,
  stockLine,
  type RackSign,
} from "@/flavors/benchlight/lib/rack";
import { describe, expect, it } from "vitest";

import { projects, skills } from "@/content/fallback";
import type { ChatReply, Question } from "@/lib/data/types";

describe("benchlight glass rack", () => {
  it("treats spellings as one stock, but not a part of a name", () => {
    expect(stockKey("Next.js")).toBe(stockKey("NextJS"));
    expect(stockKey("CSS")).not.toBe(stockKey("Tailwind CSS"));
  });

  it("lights a stick only with the signs whose stack lists it, in their gas", () => {
    const rack = rackOf(skills, projects);
    for (const stick of rack.rows.flatMap((row) => row.sticks)) {
      for (const sign of stick.signs) {
        const project = projects.find((p) => p.slug === sign.slug);
        expect(project?.stack.map(stockKey)).toContain(stockKey(stick.name));
        expect(sign.colour).toBe(fillFor(project?.status ?? "").lit);
      }
      expect(stick.signs.length).toBeLessThanOrEqual(rack.most);
    }
  });

  it("pulls the most used stick first, and every id is unique", () => {
    const rack = rackOf(skills, projects);
    const sticks = rack.rows.flatMap((row) => row.sticks);
    expect(sticks.find((s) => s.id === rack.first)?.signs).toHaveLength(
      rack.most
    );
    expect(new Set(sticks.map((s) => s.id)).size).toBe(sticks.length);
  });

  it("keeps an unbent stick as an offcut and a full one full length", () => {
    expect(stickLength(0, 4)).toBeCloseTo(0.18);
    expect(stickLength(4, 4)).toBe(1);
    expect(stickLength(2, 0)).toBeCloseTo(0.18);
  });

  it("racks only bent stock, and names the rest in the uncut bin", () => {
    const rack = rackOf(skills, projects);
    const sticks = rack.rows.flatMap((row) => row.sticks);
    for (const stick of sticks) expect(stick.signs.length).toBeGreaterThan(0);
    const uncut = rack.uncut.flatMap((bin) => bin.names);
    for (const name of uncut) {
      for (const project of projects) {
        expect(project.stack.map(stockKey)).not.toContain(stockKey(name));
      }
    }
    const listed = new Set(
      skills.flatMap((g) => g.items.map((n) => `${g.id}-${stockKey(n)}`))
    );
    expect(sticks.length + uncut.length).toBe(listed.size);
  });

  it("wires one circuit per gas, lighting the sticks in its signs", () => {
    const rack = rackOf(skills, projects);
    const sticks = rack.rows.flatMap((row) => row.sticks);
    const gases = new Set(projects.map((p) => fillFor(p.status).key));
    expect(rack.circuits.map((c) => c.gas).sort()).toEqual([...gases].sort());
    for (const circuit of rack.circuits) {
      expect(circuit.signs).toBe(
        projects.filter((p) => fillFor(p.status).key === circuit.gas).length
      );
      expect(circuit.sticks).toBe(
        sticks.filter((s) => s.signs.some((x) => x.gas === circuit.gas)).length
      );
    }
    expect(
      circuitLine({
        gas: "mercury-clear",
        light: "blue",
        colour: "#00f",
        signs: 3,
        sticks: 6,
      })
    ).toBe("Blue circuit: 6 sticks lit, in 3 signs");
    expect(
      circuitLine({
        gas: "mercury-canary",
        light: "green",
        colour: "#0f0",
        signs: 1,
        sticks: 0,
      })
    ).toBe("Green circuit: 1 sign, none of their stock on this ticket");
  });

  it("says plainly what a stick went into", () => {
    const stick = { id: "a", name: "A", group: "G", signs: [] };
    expect(stockLine(stick, 9)).toMatch(/^On the rack/);
    const one: RackSign = {
      no: "01",
      slug: "x",
      name: "X",
      colour: "#fff",
      light: "blue",
      gas: "mercury-clear",
      core: "#fff",
      cold: "#eee",
    };
    expect(stockLine({ ...stick, signs: [one] }, 9)).toBe(
      "Bent into 1 of 9 signs"
    );
  });
});

describe("benchlight test panel", () => {
  it("swings the needle within its sweep", () => {
    expect(needleAngle(0)).toBe(-SWEEP);
    expect(needleAngle(1)).toBe(SWEEP);
    expect(needleAngle(0.5)).toBe(0);
    expect(needleAngle(7)).toBe(SWEEP);
    expect(needleAngle(-1)).toBe(-SWEEP);
  });

  it("reads the load on a logarithmic scale, so a short letter moves it", () => {
    expect(loadReading(0, 1000)).toBe(0);
    expect(loadReading(1000, 1000)).toBeCloseTo(1);
    expect(loadReading(5000, 1000)).toBe(1);
    // The first hundred characters cross over a third of the dial.
    expect(loadReading(100, 1000)).toBeGreaterThan(1 / 3);
    expect(loadReading(100, 1000)).toBeLessThan(0.5);
    expect(loadReading(20, 1000)).toBeGreaterThan(loadReading(10, 1000));
  });

  it("says what the pad's count does not, and holds the line half up", () => {
    expect(loadHint("short", 7, 10, 1000)).toBe("3 more characters to send.");
    expect(loadHint("short", 9, 10, 1000)).toBe("1 more character to send.");
    expect(loadHint("empty", 0, 10, 1000)).toBe(
      "Least 10 characters, most 1000."
    );
    expect(loadHint("over", 1003, 10, 1000)).toBe("3 over.");
    expect(lineReading.held).toBe(0.5);
    expect(lineReading.off).toBe(0);
    expect(lineReading.up).toBe(1);
  });

  it("reads a letter against the pad's limits", () => {
    expect(loadOf(0, 10, 1000)).toBe("empty");
    expect(loadOf(4, 10, 1000)).toBe("short");
    expect(loadOf(10, 10, 1000)).toBe("ready");
    expect(loadOf(1001, 10, 1000)).toBe("over");
  });

  it("counts a letter answered only by a published owner reply", () => {
    const base: Question = {
      id: "q",
      slug: "q",
      by: "visitor",
      body: "Hello there",
      status: "published",
      replies: [],
      submittedAt: "2026-01-01",
      lastActivityAt: "2026-01-01",
    };
    const reply: ChatReply = {
      key: "r",
      by: "owner",
      body: "Hi",
      createdAt: "2026-01-02",
      status: "published",
    };
    const threads: Question[] = [
      base,
      { ...base, id: "a", replies: [reply] },
      { ...base, id: "b", replies: [{ ...reply, by: "visitor" }] },
    ];
    expect(answered(threads)).toBe(1);
    expect(spikeLine(1, 3)).toBe("1 of 3 answered");
    expect(spikeLine(0, 0)).toBe("Nothing on the spike yet");
  });
});

describe("benchlight rack halves", () => {
  it("splits the rows in order, into two runs of near even height", () => {
    const rack = rackOf(skills, projects);
    const [left, right] = rackHalves(rack.rows);
    expect([...left, ...right]).toEqual(rack.rows);
    const h = (rows: typeof left) =>
      rows.reduce((sum, row) => sum + row.sticks.length + 1.5, 0);
    const biggest = Math.max(
      ...rack.rows.map((row) => row.sticks.length + 1.5)
    );
    expect(Math.abs(h(left) - h(right))).toBeLessThanOrEqual(biggest);
    expect(rackHalves([])).toEqual([[], []]);
  });
});

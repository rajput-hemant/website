import { contactLine, jigOf, padLine, partKey } from "@/flavors/device/lib/jig";
import {
  cellsOf,
  flashAddress,
  flashLine,
  glyph,
  READER_WIDTH,
  yearTicks,
} from "@/flavors/device/lib/segments";
import { describe, expect, it } from "vitest";

import { changelog, projects, skills } from "@/content/fallback";

describe("device flash reader", () => {
  it("draws every digit and letter, and leaves unknown marks dark", () => {
    for (const char of "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
      expect(glyph(char).length).toBeGreaterThan(0);
    }
    expect(glyph("8")).toHaveLength(8);
    expect(glyph("a")).toEqual(glyph("A"));
    expect(glyph("~")).toEqual([]);
  });

  it("puts a full stop on the cell before it and pads to the width", () => {
    const cells = cellsOf("2026.11", 7);
    expect(cells).toHaveLength(7);
    expect(cells[3]?.dot).toBe(true);
    expect(cells[4]?.segments).toEqual(glyph("1"));
    expect(cells[6]?.segments).toEqual([]);
    expect(cellsOf("ABCDEFG", 3)).toHaveLength(3);
  });

  it("reads every change log entry in the reader's width", () => {
    for (const entry of changelog) {
      const line = flashLine(entry);
      expect(line).toMatch(/^\d{4}\.\d{2}(\.\d{2} | {3})[A-Z]{4}$/);
      const cells = cellsOf(line, READER_WIDTH);
      expect(cells.at(-1)?.segments.length).toBeGreaterThan(0);
      expect(cells.filter((cell) => cell.dot)).toHaveLength(
        line.includes("   ") ? 1 : 2
      );
      // 8 figures, a gap and 4 letters: nothing cut.
      expect(line.replaceAll(".", "")).toHaveLength(READER_WIDTH);
    }
  });

  it("leaves the day dark on a month-only entry", () => {
    expect(flashLine({ date: "2024-06-01", category: "work" })).toBe(
      "2024.06   WORK"
    );
    expect(flashLine({ date: "2024-06-12", category: "work" })).toBe(
      "2024.06.12 WORK"
    );
  });

  it("labels only the years with room, keeping both ends", () => {
    const years = [0, 3, 4, 6, 7, 8].map((i) => ({ i }));
    const at = (span: number, room: number) =>
      yearTicks(years, 8, span, room).map((y) => y.i);
    expect(at(800, 44)).toEqual([0, 3, 4, 6, 7, 8]);
    expect(at(320, 44)).toEqual([0, 4, 6, 8]);
    expect(yearTicks([{ i: 0 }], 0, 320, 34)).toEqual([{ i: 0 }]);
  });

  it("addresses entries as the change log prints them", () => {
    expect(flashAddress(0, 0)).toBe("0x00");
    expect(flashAddress(1, 10)).toBe("0x1a");
  });
});

describe("device skills jig", () => {
  it("treats spelling variants as one part, but not a part of a name", () => {
    expect(partKey("Next.js")).toBe(partKey("NextJS"));
    expect(partKey("CSS")).not.toBe(partKey("Tailwind CSS"));
  });

  it("lights a pad only where the program's stack lists the skill", () => {
    const jig = jigOf(skills, projects);
    expect(jig.programs).toHaveLength(projects.length);
    for (const bank of jig.banks) {
      for (const probe of bank.probes) {
        for (const i of probe.contacts) {
          const stack = projects[i]?.stack.map(partKey) ?? [];
          expect(stack).toContain(partKey(probe.name));
        }
      }
    }
  });

  it("presses the probe with the most contacts first", () => {
    const jig = jigOf(skills, projects);
    const all = jig.banks.flatMap((bank) => bank.probes);
    const most = Math.max(...all.map((probe) => probe.contacts.length));
    expect(all.find((probe) => probe.id === jig.first)?.contacts).toHaveLength(
      most
    );
    expect(new Set(all.map((probe) => probe.id)).size).toBe(all.length);
  });

  it("keeps every skill, with the ones no stack lists off the board by name", () => {
    const jig = jigOf(skills, projects);
    const onBoard = jig.banks.flatMap((bank) => bank.probes);
    // No probe reads zero: those skills are named off the board instead.
    for (const probe of onBoard)
      expect(probe.contacts.length).toBeGreaterThan(0);
    const off = jig.offBoard.flatMap((group) => group.names);
    for (const name of off) {
      for (const project of projects) {
        expect(project.stack.map(partKey)).not.toContain(partKey(name));
      }
    }
    const listed = new Set(
      skills.flatMap((group) =>
        group.items.map((n) => `${group.id}-${partKey(n)}`)
      )
    );
    expect(onBoard.length + off.length).toBe(listed.size);
    // Most contacts first within a bank.
    for (const bank of jig.banks) {
      const counts = bank.probes.map((p) => p.contacts.length);
      expect(counts).toEqual([...counts].sort((a, b) => b - a));
    }
  });

  it("answers a pressed pad with the probes its stack lists, both ways round", () => {
    const jig = jigOf(skills, projects);
    const probes = jig.banks.flatMap((bank) => bank.probes);
    jig.programs.forEach((program, i) => {
      for (const id of program.parts) {
        expect(probes.find((p) => p.id === id)?.contacts).toContain(i);
      }
      const touching = probes.filter((p) => p.contacts.includes(i));
      expect(program.parts).toHaveLength(touching.length);
    });
    const program = { no: 1, slug: "a", name: "A", stack: [], parts: [] };
    expect(padLine(program)).toMatch(/^No probe/);
    expect(padLine({ ...program, parts: ["x"] })).toBe("1 probe answers");
    expect(padLine({ ...program, parts: ["x", "y"] })).toBe("2 probes answer");
  });

  it("names the stack of a pad no probe answers", () => {
    const program = { no: 1, slug: "a", name: "A", parts: [] };
    expect(padLine({ ...program, stack: ["X"] })).toBe(
      "Stack X is not on this sheet"
    );
    expect(padLine({ ...program, stack: ["X", "Y"] })).toBe(
      "Stack X, Y: neither is on this sheet"
    );
    expect(padLine({ ...program, stack: ["X", "Y", "Z"] })).toBe(
      "Stack X, Y, Z: none is on this sheet"
    );
  });

  it("says an open probe plainly", () => {
    const probe = { id: "x", name: "X", group: "G", contacts: [] };
    expect(contactLine(probe, 9)).toMatch(/^Open/);
    expect(contactLine({ ...probe, contacts: [0, 2] }, 9)).toBe(
      "Contact 2 of 9"
    );
  });

  it("drops empty groups", () => {
    const jig = jigOf([{ id: "e", title: "Empty", items: [] }], projects);
    expect(jig.banks).toEqual([]);
    expect(jig.first).toBe("");
  });
});

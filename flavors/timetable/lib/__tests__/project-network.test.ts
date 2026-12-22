import {
  buildProjectNetwork,
  lineCodes,
  MAP_COLOURS,
  sharedStack,
  type NetworkProject,
} from "@/flavors/timetable/lib/project-network";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback";

const p = (slug: string, stack: string[]): NetworkProject => ({
  slug,
  name: slug.toUpperCase(),
  stack,
});

describe("buildProjectNetwork", () => {
  it("makes a line of each shared technology and merges identical ones", () => {
    const net = buildProjectNetwork([
      p("a", ["TS", "Next", "Tailwind"]),
      p("b", ["TS", "Next", "Tailwind"]),
      p("c", ["TS"]),
    ]);
    expect(net.lines.map((l) => l.techs)).toEqual([
      ["TS"],
      ["Next", "Tailwind"],
    ]);
    expect(net.lines[1]?.name).toBe("Next");
    expect(net.stations.find((s) => s.slug === "a")?.interchange).toBe(true);
    expect(net.stations.find((s) => s.slug === "c")?.interchange).toBe(false);
  });

  it("gives a project that shares nothing its own line, named after its first technology", () => {
    const net = buildProjectNetwork([
      p("a", ["TS"]),
      p("b", ["TS"]),
      p("solo", ["Flutter", "Dart"]),
      p("bare", []),
    ]);
    expect(net.lines.map((l) => l.name)).toEqual(["TS", "Flutter", "Web"]);
    for (const station of net.stations) {
      expect(station.lines.length).toBeGreaterThan(0);
    }
  });

  it("keeps every line's stations side by side for the bundled projects", () => {
    const net = buildProjectNetwork(projects);
    expect(net.stations).toHaveLength(projects.length);
    for (const line of net.lines) {
      const cols = line.stations.map(
        (slug) => net.stations.find((s) => s.slug === slug)?.col ?? -1
      );
      expect(Math.max(...cols) - Math.min(...cols) + 1).toBe(cols.length);
      expect([line.from, line.to]).toEqual([
        Math.min(...cols),
        Math.max(...cols),
      ]);
    }
  });

  it("only shares a row between runs with a free column, and never in one colour", () => {
    const net = buildProjectNetwork(projects);
    for (const a of net.lines) {
      for (const b of net.lines) {
        if (a === b || a.row !== b.row) continue;
        expect(a.to < b.from - 1 || a.from > b.to + 1).toBe(true);
        expect(a.colour).not.toBe(b.colour);
      }
    }
  });

  it("lists each station's rows to match the lines that call there", () => {
    const net = buildProjectNetwork(projects);
    for (const station of net.stations) {
      const rows = station.lines.map(
        (id) => net.lines.find((l) => l.id === id)?.row
      );
      expect(rows).toEqual(station.rows);
      expect([...station.rows].sort((x, y) => x - y)).toEqual(station.rows);
    }
  });

  it("makes unique line ids", () => {
    const net = buildProjectNetwork([p("a", ["C++"]), p("b", ["C#"])]);
    expect(new Set(net.lines.map((l) => l.id)).size).toBe(2);
  });

  it("lays out nothing for no projects", () => {
    expect(buildProjectNetwork([])).toEqual({
      cols: 0,
      rows: 0,
      lines: [],
      stations: [],
    });
  });
});

describe("line identity", () => {
  it("gives every bundled line its own colour and its own roundel", () => {
    const net = buildProjectNetwork(projects);
    expect(net.lines.length).toBeLessThanOrEqual(MAP_COLOURS);
    const colours = net.lines.map((l) => l.colour);
    expect(new Set(colours).size).toBe(colours.length);
    const codes = net.lines.map((l) => l.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("uses one letter, or two where initials clash", () => {
    expect(lineCodes(["TypeScript", "Next.js", "Three.js"])).toEqual([
      "TS",
      "N",
      "TJ",
    ]);
    expect(lineCodes(["Rust", "Go"])).toEqual(["R", "G"]);
  });

  it("numbers two-letter codes that still clash", () => {
    const codes = lineCodes(["Tailwind", "Tauri"]);
    expect(new Set(codes).size).toBe(2);
  });
});

describe("sharedStack", () => {
  it("keeps the first stack's order", () => {
    expect(sharedStack(["A", "B", "C"], ["C", "A"])).toEqual(["A", "C"]);
  });
});

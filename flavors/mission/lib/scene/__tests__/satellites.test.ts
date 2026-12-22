import { flightPlan } from "@/flavors/mission/lib/flight";
import { drawGlobe } from "@/flavors/mission/lib/scene/drawing";
import { boardFor, poses, SITE } from "@/flavors/mission/lib/scene/poses";
import {
  launchPoint,
  missionItem,
  satSlot,
  shell,
  STATE_LINE,
  yearOf,
} from "@/flavors/mission/lib/scene/satellites";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";
import { DEG } from "@/lib/scene/math";

const length = (p: readonly number[]) =>
  Math.hypot(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0);

describe("satellites", () => {
  it("puts later launches on higher shells, capped", () => {
    expect(shell(2022, 2022)).toBeCloseTo(1.07);
    expect(shell(2024, 2022)).toBeGreaterThan(shell(2023, 2022));
    expect(shell(2040, 2022)).toBe(shell(2026, 2022));
  });

  it("places every slot on its shell", () => {
    for (let i = 0; i < 9; i++) {
      expect(length(satSlot(i, 9, 2024, 2022))).toBeCloseTo(shell(2024, 2022));
    }
  });

  it("starts the launch arc on the pad and ends it in the slot", () => {
    const slot = satSlot(2, 5, 2023, 2022);
    const out: [number, number, number] = [0, 0, 0];
    const pad = launchPoint(slot, 0, out);
    expect(length(pad)).toBeCloseTo(1);
    const lat = Math.asin(pad[1]) / DEG;
    expect(lat).toBeCloseTo(SITE.lat, 0);
    const end = [...launchPoint(slot, 1, out)];
    for (let k = 0; k < 3; k++) expect(end[k]).toBeCloseTo(slot[k] ?? 0);
    // Mid flight it clears the globe, and writes into the same array.
    expect(length(launchPoint(slot, 0.5, out))).toBeGreaterThan(1.2);
    expect(launchPoint(slot, 0.5, out)).toBe(out);
  });

  it("reads the launch year at a mission time", () => {
    const t0 = 2024 * 12 + 5;
    expect(yearOf(t0, 0)).toBe(2024);
    expect(yearOf(t0, 7)).toBe(2025);
    expect(yearOf(t0, -6)).toBe(2023);
  });

  it("carries a mission as a scene item", () => {
    expect(missionItem("lipi", 2023, STATE_LINE.inflight, "LP-23")).toEqual({
      "data-scene-item": "mission:lipi",
      "data-scene-href": "/projects/lipi",
      "data-scene-weight": 2023,
      "data-scene-line": 3,
      "data-scene-label": "LP-23",
    });
  });

  it("draws satellites on the poster only where the pose flies them", () => {
    const board = boardFor(
      flightPlan(experience, projects, new Date(2026, 0, 1))
    );
    const missions = projects.flatMap((p) =>
      p.year === null ? [] : [{ year: p.year, line: STATE_LINE.nominal }]
    );
    expect(drawGlobe(board, poses.work, board.now, missions).sats).toEqual([]);
    const shown = drawGlobe(board, poses.projects, board.now, missions).sats;
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThanOrEqual(missions.length);
    // Before the first launch, nothing is in orbit yet.
    const early = drawGlobe(board, poses.projects, -60, missions).sats;
    expect(early).toEqual([]);
  });
});

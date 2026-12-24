import { describe, expect, it } from "vitest";

import type { Update } from "@/lib/data/types";

import {
  monthLabel,
  monthOf,
  sownBy,
  stageAt,
  trayOf,
  yearTicks,
} from "../tray";

const entry = (id: string, date: string): Update => ({
  id,
  date,
  text: `Entry ${id}`,
  category: "work",
});

describe("the seed tray", () => {
  it("counts months from ISO dates and labels them", () => {
    expect(monthOf("2025-09-12")).toBe(2025 * 12 + 8);
    expect(monthOf("2025-13-01")).toBeNull();
    expect(monthOf("soon")).toBeNull();
    expect(monthLabel(2025 * 12 + 8)).toBe("Sep 2025");
  });

  it("sows every readable entry oldest first, up to the season noted", () => {
    const tray = trayOf(
      [
        entry("c", "2026-05-01"),
        entry("a", "2020-08-02"),
        entry("x", "later"),
        entry("b", "2024-06-30"),
      ],
      "2026-09-25"
    );
    expect(tray.cells.map((c) => c.id)).toEqual(["a", "b", "c"]);
    expect(tray.from).toBe(2020 * 12 + 7);
    expect(tray.to).toBe(2026 * 12 + 8);
    expect(sownBy(tray, tray.to)).toBe(3);
    expect(sownBy(tray, 2024 * 12 + 5)).toBe(2);
    expect(sownBy(tray, tray.from - 1)).toBe(0);
  });

  it("keeps the newest entry sown when it is later than the note", () => {
    const tray = trayOf([entry("a", "2026-11-01")], "2026-09-25");
    expect(tray.to).toBe(2026 * 12 + 10);
    expect(stageAt(tray.cells[0]?.sown ?? 0, tray.to)).toBe(1);
  });

  it("grows a cell one stage per threshold passed, bare soil before sowing", () => {
    const sown = 100;
    expect(stageAt(sown, 99)).toBe(0);
    expect(stageAt(sown, 100)).toBe(1);
    expect(stageAt(sown, 101)).toBe(2);
    expect(stageAt(sown, 103)).toBe(3);
    expect(stageAt(sown, 109)).toBe(4);
    expect(stageAt(sown, 118)).toBe(5);
    expect(stageAt(sown, 124)).toBe(6);
    expect(stageAt(sown, 400)).toBe(6);
  });

  it("an empty ledger makes an empty tray at the season noted", () => {
    const tray = trayOf([], "2026-09-25");
    expect(tray.cells).toEqual([]);
    expect(tray.from).toBe(tray.to);
  });

  it("puts a tick on each January inside the span", () => {
    expect(yearTicks(2020 * 12 + 7, 2023 * 12 + 2)).toEqual([
      2021 * 12,
      2022 * 12,
      2023 * 12,
    ]);
    expect(yearTicks(2024 * 12, 2024 * 12)).toEqual([2024 * 12]);
  });
});

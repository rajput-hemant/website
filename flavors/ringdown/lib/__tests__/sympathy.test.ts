import {
  bobsFor,
  byStart,
  DRIVE_DEG,
  loudest,
  mostShared,
  overlap,
  PULL_MAX_DEG,
  pullDeg,
  responses,
  sharedText,
  swingKeys,
  type SympathyRole,
} from "@/flavors/ringdown/lib/harmonograph/sympathy";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback";
import { monthIndex } from "@/lib/format";

const today = monthIndex(new Date("2026-12-24"));
const roles: SympathyRole[] = byStart(
  experience.map((r) => ({
    id: r.id,
    company: r.company,
    start: monthIndex(r.startDate),
    end: r.endDate ? monthIndex(r.endDate) : today,
    running: !r.endDate,
  }))
);
const at = (id: string) => roles.findIndex((r) => r.id === id);

describe("the weights in sympathy", () => {
  it("hangs the roles oldest first", () => {
    expect(roles.map((r) => r.id)).toEqual([
      "fastlane",
      "mixr",
      "lightwork",
      "proghit",
      "blai",
      "zunta",
    ]);
  });

  it("counts the months two roles ran at once", () => {
    const proghit = roles[at("proghit")];
    const lightwork = roles[at("lightwork")];
    const zunta = roles[at("zunta")];
    if (!proghit || !lightwork || !zunta) throw new Error("roles");
    expect(overlap(proghit, lightwork)).toBe(10);
    // Zunta began the month Proghit ended: they never ran together.
    expect(overlap(proghit, zunta)).toBe(0);
  });

  it("swings each role by the share of its months beside the driver", () => {
    const rs = responses(roles, at("proghit"));
    expect(rs[at("proghit")]?.share).toBe(1);
    expect(rs[at("lightwork")]).toEqual({ shared: 10, months: 10, share: 1 });
    expect(rs[at("fastlane")]).toEqual({ shared: 12, months: 15, share: 0.8 });
    expect(rs[at("blai")]).toEqual({ shared: 4, months: 8, share: 0.5 });
    expect(rs[at("zunta")]?.share).toBe(0);
    expect(loudest(rs, at("proghit"))).toBe(at("lightwork"));
    const fast = rs[at("fastlane")];
    if (!fast) throw new Error("fastlane");
    expect(sharedText(fast)).toBe("12 of its 15 months");
  });

  it("says when nothing answers", () => {
    const lone: SympathyRole[] = [
      { id: "a", company: "A", start: 0, end: 5, running: false },
      { id: "b", company: "B", start: 10, end: 12, running: true },
    ];
    const rs = responses(lone, 0);
    expect(loudest(rs, 0)).toBe(-1);
    const b = rs[1];
    if (!b) throw new Error("b");
    expect(sharedText(b)).toBe("none of its 2 months");
  });

  it("opens on the role that shared the most", () => {
    expect(mostShared(roles)).toBe(at("proghit"));
    expect(mostShared([])).toBe(0);
  });

  it("makes a long role's rod longer and slower", () => {
    const bobs = bobsFor(roles);
    const fast = bobs[at("fastlane")];
    const mixr = bobs[at("mixr")];
    if (!fast || !mixr) throw new Error("bobs");
    expect(fast.length).toBeGreaterThan(mixr.length);
    expect(fast.period).toBeGreaterThan(mixr.period);
    for (const b of bobs) {
      expect(b.length).toBeGreaterThanOrEqual(0.42);
      expect(b.length).toBeLessThanOrEqual(1);
      expect(b.period).toBeGreaterThan(1);
      expect(b.period).toBeLessThan(2.1);
    }
  });

  it("rings the driver down from its pull and builds the others up", () => {
    const driver = swingKeys(DRIVE_DEG, 1.6, true);
    expect(driver[0]).toEqual({ offset: 0, deg: DRIVE_DEG });
    expect(driver.at(-1)).toEqual({ offset: 1, deg: 0 });
    const other = swingKeys(6, 1.4, false);
    expect(other[0]?.deg).toBe(0);
    expect(other.at(-1)?.deg).toBe(0);
    const peak = Math.max(...other.map((k) => Math.abs(k.deg)));
    expect(peak).toBeGreaterThan(2);
    expect(peak).toBeLessThanOrEqual(6);
    // The swing dies away: the last second is far smaller than the first.
    const late = other.filter((k) => k.offset > 0.85);
    expect(Math.max(...late.map((k) => Math.abs(k.deg)))).toBeLessThan(0.6);
  });

  it("turns a sideways pull into degrees, within the stop", () => {
    expect(pullDeg(0, 100)).toBe(0);
    expect(pullDeg(100, 100)).toBe(PULL_MAX_DEG);
    expect(pullDeg(-100, 100)).toBe(-PULL_MAX_DEG);
    expect(pullDeg(10, 100)).toBeCloseTo(5.71, 1);
  });
});

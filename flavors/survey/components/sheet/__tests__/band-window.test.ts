import { plateWindow } from "@/flavors/survey/components/projects/site-plate";
import {
  BAND_ASPECT,
  bandWindow,
} from "@/flavors/survey/components/sheet/ground-band";
import { workSpan } from "@/flavors/survey/components/work/section-cut";
import { buildRelief, screenY, SHEET } from "@/flavors/survey/lib/relief";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";

const relief = buildRelief(experience, projects, new Date(2026, 11, 20));

describe("band windows", () => {
  it("fills a whole-sheet band neat line to neat line, summits and all", () => {
    const win = bandWindow(relief, "now", undefined, true);
    expect(win.w / win.h).toBeCloseTo(BAND_ASPECT);
    expect(win.cx - win.w / 2).toBeLessThanOrEqual(SHEET.X0);
    expect(win.cx + win.w / 2).toBeGreaterThanOrEqual(SHEET.X1);
    // No wider than the sheet needs: the empty margins are gone.
    expect(win.w).toBeLessThan(SHEET.W + 60);
    // Down to the south neat line, where the years are lettered.
    expect(win.cy + win.h / 2).toBeGreaterThanOrEqual(
      SHEET.Y0 + SHEET.P * SHEET.YS
    );
  });

  it("ends the section at the coast", () => {
    expect(workSpan(relief).x1).toBeLessThanOrEqual(relief.coast);
  });

  it("frames each site on its plate with the ground north of it", () => {
    relief.sites.forEach((site, i) => {
      const near = [relief.sites[i - 1], relief.sites[i + 1]].filter(
        (s) => s !== undefined
      );
      const win = plateWindow(site, near);
      expect(win.w / win.h).toBeCloseTo(2);
      expect(site.x).toBeGreaterThan(win.cx - win.w / 2);
      expect(site.x).toBeLessThan(win.cx + win.w / 2);
      const y = screenY(site.p);
      expect(y).toBeGreaterThan(win.cy - win.h / 2);
      expect(y).toBeLessThan(win.cy + win.h / 2);
      // The boundary with employment is in view, north of the site.
      expect(screenY(SHEET.BOUNDARY)).toBeGreaterThan(win.cy - win.h / 2);
      // And the neighbours its sight lines run to, unless far south.
      for (const s of near) {
        if (s.p - site.p > 120) continue;
        expect(screenY(s.p)).toBeLessThan(win.cy + win.h / 2);
      }
    });
  });
});

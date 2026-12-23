import { programsOf } from "@/flavors/device/lib/product";
import {
  ARMED_MS,
  disarm,
  hold,
  loadPrograms,
  presets,
  press,
  release,
  selectedHref,
  step,
  tapDisplay,
  unitStore,
} from "@/flavors/device/lib/unit-store";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { projects } from "@/content/fallback";

const programs = programsOf(projects);

beforeEach(() => {
  unitStore.setState({
    programs: [],
    selected: 0,
    pressed: null,
    hovered: null,
    steps: 0,
    armed: false,
  });
  disarm();
});

describe("device unit store", () => {
  it("keeps the selection across pages with the same programs", () => {
    loadPrograms(programs);
    step(3);
    loadPrograms(programsOf(projects));
    expect(unitStore.getState().selected).toBe(3);
    loadPrograms(programs, 1);
    expect(unitStore.getState().selected).toBe(1);
  });

  it("steps with the keys and wraps", () => {
    loadPrograms(programs, 0);
    press("prev");
    expect(unitStore.getState().selected).toBe(programs.length - 1);
    press("next");
    expect(unitStore.getState().selected).toBe(0);
    expect(unitStore.getState().steps).toBe(2);
  });

  it("puts the featured programs on the presets", () => {
    loadPrograms(programs, 0);
    const first = presets(programs)[0];
    press("p1");
    expect(unitStore.getState().selected).toBe(first ?? 0);
    expect(selectedHref()).toBe(`/projects/${programs[first ?? 0]?.slug}`);
  });

  it("holds a key without acting until release", () => {
    loadPrograms(programs, 0);
    hold("next");
    expect(unitStore.getState()).toMatchObject({
      pressed: "next",
      selected: 0,
    });
    release();
    expect(unitStore.getState().pressed).toBeNull();
  });

  it("wakes the display on a first tap and opens on the second", () => {
    vi.useFakeTimers();
    try {
      expect(tapDisplay()).toBe(false);
      expect(unitStore.getState().armed).toBe(true);
      expect(tapDisplay()).toBe(true);
      expect(unitStore.getState().armed).toBe(false);
      // A woken display that waits too long goes back to sleep.
      expect(tapDisplay()).toBe(false);
      vi.advanceTimersByTime(ARMED_MS + 1);
      expect(unitStore.getState().armed).toBe(false);
      expect(tapDisplay()).toBe(false);
      disarm();
      expect(unitStore.getState().armed).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

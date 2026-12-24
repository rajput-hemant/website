import { createStore } from "zustand/vanilla";

import { stepIndex, type Program } from "./product";
import type { ControlId } from "./scene/model";

/**
 * The unit's state, shared by the 3D controls, the HTML twin and the
 * readout: which program is selected and which control is held. A plain
 * store with no three.js, so the page's own controls work without the
 * scene, and the scene's dial and keys drive the same selection.
 */
export type UnitState = {
  programs: readonly Program[];
  selected: number;
  /** A control held down, by a pointer on the unit or its HTML twin. */
  pressed: ControlId | null;
  /** The control under a fine pointer on the unit. */
  hovered: ControlId | null;
  /** Bumped on every change of program, so listeners can tell a step from a load. */
  steps: number;
  /**
   * The display woken by a first tap of a finger: it lights in signal
   * orange, and a second tap on it opens the program. A thumb that lands
   * on it by chance only wakes it.
   */
  armed: boolean;
  /** Bumped to run the program's name across the display again. */
  shows: number;
};

/** CSS px of drag per dial detent, on the unit and on its HTML twin alike. */
export const DETENT_PX = 26;

export const unitStore = createStore<UnitState>()(() => ({
  programs: [],
  selected: 0,
  pressed: null,
  hovered: null,
  steps: 0,
  armed: false,
  shows: 0,
}));

/** Runs the selected program's name across the display again. */
export function showName() {
  unitStore.setState({ shows: unitStore.getState().shows + 1 });
}

/** How long a woken display waits for its second tap, ms. */
export const ARMED_MS = 4000;
let armTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * A finger's tap on the display: the first wakes it, a second within
 * `ARMED_MS` is the one that opens. Whether this tap should open.
 */
export function tapDisplay(): boolean {
  clearTimeout(armTimer);
  if (unitStore.getState().armed) {
    unitStore.setState({ armed: false });
    return true;
  }
  unitStore.setState({ armed: true });
  armTimer = setTimeout(disarm, ARMED_MS);
  return false;
}

/** The display back to sleep: its wait ran out, or the hand went elsewhere. */
export function disarm() {
  clearTimeout(armTimer);
  if (unitStore.getState().armed) unitStore.setState({ armed: false });
}

/** The first four featured programs sit on the preset keys. */
export function presets(programs: readonly Program[]): number[] {
  const featured = programs
    .map((program, i) => (program.featured ? i : -1))
    .filter((i) => i >= 0);
  return featured.slice(0, 4);
}

/** The program index a preset key selects, or null when it has none. */
export function presetIndex(
  programs: readonly Program[],
  control: ControlId
): number | null {
  const match = /^p([1-4])$/.exec(control);
  if (!match) return null;
  return presets(programs)[Number(match[1]) - 1] ?? null;
}

/**
 * Loads a page's programs. A page that names a program selects it; any
 * other keeps the current selection while the programs are the same, so
 * the dial stays where the visitor left it from page to page.
 */
export function loadPrograms(programs: readonly Program[], selected?: number) {
  const s = unitStore.getState();
  const same =
    s.programs.length === programs.length &&
    s.programs.every((program, i) => program.slug === programs[i]?.slug);
  const index = Math.min(
    Math.max(0, selected ?? (same ? s.selected : 0)),
    Math.max(0, programs.length - 1)
  );
  if (same && s.selected === index) return;
  unitStore.setState({
    programs: same ? s.programs : programs,
    selected: index,
    pressed: null,
  });
}

export function select(index: number) {
  const { programs, selected, steps } = unitStore.getState();
  if (index < 0 || index >= programs.length || index === selected) return;
  unitStore.setState({ selected: index, steps: steps + 1 });
}

export function step(delta: number) {
  const { programs, selected } = unitStore.getState();
  select(stepIndex(selected, delta, programs.length));
}

/** A control pressed: the keys act at once, as hardware keys do. */
export function press(control: ControlId) {
  const { programs } = unitStore.getState();
  unitStore.setState({ pressed: control });
  if (control === "prev") step(-1);
  else if (control === "next") step(1);
  else {
    const preset = presetIndex(programs, control);
    if (preset !== null) select(preset);
  }
}

/** Shows a control held down without acting yet; a pointer acts on release. */
export function hold(control: ControlId) {
  if (unitStore.getState().pressed !== control) {
    unitStore.setState({ pressed: control });
  }
}

export function release() {
  if (unitStore.getState().pressed) unitStore.setState({ pressed: null });
}

export function hover(control: ControlId | null) {
  if (unitStore.getState().hovered !== control) {
    unitStore.setState({ hovered: control });
  }
}

/** The selected program's page. */
export function selectedHref(state: UnitState = unitStore.getState()) {
  const program = state.programs[state.selected];
  return program ? `/projects/${program.slug}` : "/projects";
}

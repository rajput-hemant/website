"use client";

import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type { Drop, Material } from "./model";
import { MIN_CUT } from "./section";

/**
 * What the reader is doing to the model on this page, shared by the DOM
 * controls, the poster and the scene. Session state, never saved.
 *
 * - `cut`: where the section plane crosses the project page's piece, as a
 *   fraction of its length from the west face: 1 leaves it whole, and
 *   everything east of the plane is cut away. Never below {@link MIN_CUT},
 *   so a sliver always stands.
 * - `built`: how much of the work page's building stands, in storeys (a
 *   fraction lowers the next storey in).
 * - `only`: the catalogue's material filter; other pieces fade to foam.
 * - `drops`: foam blocks a visitor set down on the 404's empty site, bays.
 * - `picked`: the card or test block last clicked on a review table (Ask,
 *   Lab), with a count so the same one picked twice is news.
 */
export type ModelState = {
  cut: number;
  built: number;
  only: Material | null;
  drops: readonly Drop[];
  picked: { id: string; n: number } | null;
};

export { MIN_CUT };

export const MAX_DROPS = 5;

export const modelStore = createStore<ModelState>(() => ({
  cut: 1,
  built: Number.POSITIVE_INFINITY,
  only: null,
  drops: [],
  picked: null,
}));

export const setCut = (cut: number) =>
  modelStore.setState({ cut: Math.min(1, Math.max(MIN_CUT, cut)) });

export const setBuilt = (built: number) => modelStore.setState({ built });

export const setOnly = (only: Material | null) => modelStore.setState({ only });

/** Sets a foam block down; the oldest goes once there are {@link MAX_DROPS}. */
export const dropBlock = (i: number, j: number) =>
  modelStore.setState((s) => ({
    drops: [...s.drops, { i, j, n: (s.drops.at(-1)?.n ?? 0) + 1 }].slice(
      -MAX_DROPS
    ),
  }));

export const clearDrops = () => modelStore.setState({ drops: [] });

export function useModel<T>(selector: (state: ModelState) => T): T {
  return useStore(modelStore, selector);
}

/** A card or test block clicked on a review table. */
export const pickItem = (id: string) =>
  modelStore.setState((s) => ({ picked: { id, n: (s.picked?.n ?? 0) + 1 } }));

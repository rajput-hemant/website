"use client";

import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type { Material } from "./model";

/**
 * What the reader is doing to the model on this page, shared by the DOM
 * controls, the poster and the scene. Session state, never saved.
 *
 * - `cut`: the section plane through the project page's piece, 0 (west
 *   face, nothing cut) to 1 (east face).
 * - `built`: how much of the work page's building stands, in storeys (a
 *   fraction lowers the next storey in).
 * - `only`: the catalogue's material filter; other pieces fade to foam.
 * - `drops`: foam blocks a visitor set down on the 404's empty site, bays.
 */
export type ModelState = {
  cut: number;
  built: number;
  only: Material | null;
  drops: readonly { i: number; j: number }[];
};

export const MAX_DROPS = 5;

export const modelStore = createStore<ModelState>(() => ({
  cut: 0.5,
  built: Number.POSITIVE_INFINITY,
  only: null,
  drops: [],
}));

export const setCut = (cut: number) =>
  modelStore.setState({ cut: Math.min(1, Math.max(0, cut)) });

export const setBuilt = (built: number) => modelStore.setState({ built });

export const setOnly = (only: Material | null) => modelStore.setState({ only });

/** Sets a foam block down; the oldest goes once there are {@link MAX_DROPS}. */
export const dropBlock = (i: number, j: number) =>
  modelStore.setState((s) => ({
    drops: [...s.drops, { i, j }].slice(-MAX_DROPS),
  }));

export const clearDrops = () => modelStore.setState({ drops: [] });

export function useModel<T>(selector: (state: ModelState) => T): T {
  return useStore(modelStore, selector);
}

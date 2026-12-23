import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type { Side } from "./release";

/**
 * What the visitor asked the record to do: play (turn under the light) and
 * which side is up. The stage's buttons write it and the scene reads it, so
 * neither imports the other. Tiny, so it can sit in the initial JS.
 */
export type Deck = {
  playing: boolean;
  side: Side;
  /**
   * The track the needle sits on ("A2"), or null with the arm on its rest.
   * On a release page the section being read sets it.
   */
  needle: string | null;
  /** When the reader last scrolled the sleeve notes (performance.now ms): the record turns for a while after. */
  spunAt: number;
};

export const deckStore = createStore<Deck>()(() => ({
  playing: false,
  side: "A",
  needle: null,
  spunAt: Number.NEGATIVE_INFINITY,
}));

export const setPlaying = (playing: boolean) => deckStore.setState({ playing });

export const setSide = (side: Side) => deckStore.setState({ side });

/** Back to side A, at rest: a new page starts a new listen. */
export const resetDeck = () =>
  deckStore.setState({
    playing: false,
    side: "A",
    needle: null,
    spunAt: Number.NEGATIVE_INFINITY,
  });

/** Drops the needle on a track, turning the record over first if it is on the other side. */
export const dropNeedle = (code: string | null, side?: Side) =>
  deckStore.setState(side ? { needle: code, side } : { needle: code });

/** The reader moved through the notes: the record turns a little longer. */
export const spin = (now: number) => deckStore.setState({ spunAt: now });

/** How long the record keeps turning after the reader last scrolled, in ms. */
export const SPIN_MS = 3000;

export function useDeck<T>(selector: (deck: Deck) => T): T {
  return useStore(deckStore, selector);
}

/** The longest a single play keeps the scene awake, in scene seconds. */
export const PLAY_LIMIT = 90;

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
};

export const deckStore = createStore<Deck>()(() => ({
  playing: false,
  side: "A",
}));

export const setPlaying = (playing: boolean) => deckStore.setState({ playing });

export const setSide = (side: Side) => deckStore.setState({ side });

/** Back to side A, at rest: a new page starts a new listen. */
export const resetDeck = () =>
  deckStore.setState({ playing: false, side: "A" });

export function useDeck<T>(selector: (deck: Deck) => T): T {
  return useStore(deckStore, selector);
}

/** The longest a single play keeps the scene awake, in scene seconds. */
export const PLAY_LIMIT = 90;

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
  /** How far into the needle's band the stylus sits, 0 at its outer edge to 1 at its inner. */
  at: number;
  /**
   * Where the needle is on the release's whole travel, 0 (side A's lead-in)
   * to 1 (the last run-out), or null with the arm on its rest.
   */
  travel: number | null;
  /** When the reader last scrolled the sleeve notes (performance.now ms): the record turns for a while after. */
  spunAt: number;
};

/** Where in its band the stylus sits when only the track is known. */
export const NEEDLE_AT = 0.3;

/** Play with no track set: the stylus is set down this far into the first band (0 its outer edge). */
export const LEAD_IN = 0.08;

export const deckStore = createStore<Deck>()(() => ({
  playing: false,
  side: "A",
  needle: null,
  at: NEEDLE_AT,
  travel: null,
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
    at: NEEDLE_AT,
    travel: null,
    spunAt: Number.NEGATIVE_INFINITY,
  });

/** Drops the needle on a track, turning the record over first if it is on the other side. */
export const dropNeedle = (code: string | null, side?: Side) =>
  deckStore.setState(
    side
      ? { needle: code, side, at: NEEDLE_AT, travel: null }
      : { needle: code, at: NEEDLE_AT, travel: null }
  );

/**
 * Sets the needle down anywhere on the release's travel: on band `code`
 * of `side`, `at` of the way into it, `travel` along the whole record.
 * Writes nothing when nothing changed, so a still pointer wakes no one.
 */
export function placeNeedle(
  code: string,
  side: Side,
  at: number,
  travel: number
) {
  const deck = deckStore.getState();
  if (
    deck.needle === code &&
    deck.side === side &&
    deck.at === at &&
    deck.travel === travel
  ) {
    return;
  }
  deckStore.setState({ needle: code, side, at, travel });
}

/** The reader moved through the notes: the record turns a little longer. */
export const spin = (now: number) => deckStore.setState({ spunAt: now });

/** How long the record keeps turning after the reader last scrolled, in ms. */
export const SPIN_MS = 3000;

export function useDeck<T>(selector: (deck: Deck) => T): T {
  return useStore(deckStore, selector);
}

/** The longest a single play keeps the scene awake, in scene seconds. */
export const PLAY_LIMIT = 90;

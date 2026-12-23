"use client";

import * as React from "react";
import { StageArt } from "@/flavors/runout/components/art/stage-art";
import { deckStore, setSide, useDeck } from "@/flavors/runout/lib/deck";
import {
  decodeBoard,
  releaseItem,
  releaseKeyOf,
  stageTilt,
  type StageRelease,
} from "@/flavors/runout/lib/stage";
import { createPortal } from "react-dom";

import { sceneStore } from "@/lib/scene/store";

const tilt = stageTilt();

/**
 * The still answers hover too. With no live scene (reduced motion, no
 * WebGL, 3D off, or before it starts) pointing at or focusing a release
 * draws that release's still over the slot's own, and the caption follows
 * it, as the live record would. The last pick stays, as it does live.
 * The deck answers too: turning over shows the other side, and taking the
 * tonearm (or reading the notes) sets the drawn stylus on that track's
 * band. Loaded after idle; once the scene is live it steps aside.
 */
export function PosterSwap({ slot }: { slot: HTMLElement }) {
  const poster = slot.querySelector<HTMLElement>("[data-scene-poster]");
  const board = React.useMemo(
    () => decodeBoard(slot.dataset.sceneBoard ?? null),
    [slot]
  );
  const releases = React.useMemo(() => board?.releases ?? [], [board]);
  const [shown, setShown] = React.useState<StageRelease | null>(null);
  const side = useDeck((deck) => deck.side);
  const needle = useDeck((deck) => deck.needle);
  const at = useDeck((deck) => deck.at);
  const moved = side !== "A" || needle !== null;
  const drawn = shown ?? (moved ? releases[board?.current ?? 0] : undefined);
  const drawnKey = React.useRef(releases[board?.current ?? 0]?.key);
  React.useEffect(() => {
    if (drawn) drawnKey.current = drawn.key;
  }, [drawn]);

  React.useEffect(() => {
    const pick = (event: Event) => {
      if (document.documentElement.dataset.sceneLive !== undefined) return;
      if (!(event.target instanceof Element)) return;
      const id =
        event.target.closest<HTMLElement>("[data-scene-item]")?.dataset
          .sceneItem;
      const key = releaseKeyOf(id ?? null);
      const next = releases.find((r) => r.key === key);
      if (!next) return;
      // A new record comes out side A up, as it does live.
      if (next.key !== drawnKey.current && deckStore.getState().side !== "A")
        setSide("A");
      setShown(next);
      sceneStore.setState({ active: releaseItem(next.key) });
    };
    document.addEventListener("pointerover", pick);
    document.addEventListener("focusin", pick);
    return () => {
      document.removeEventListener("pointerover", pick);
      document.removeEventListener("focusin", pick);
    };
  }, [releases]);

  React.useEffect(() => {
    if (!poster) return;
    poster.toggleAttribute("data-swapped", drawn !== undefined);
    return () => poster.removeAttribute("data-swapped");
  }, [poster, drawn]);

  if (!poster || !drawn) return null;
  return createPortal(
    <StageArt
      key={drawn.key}
      spec={drawn}
      side={side}
      needle={needle}
      at={at}
      className="poster-swap absolute inset-0 size-full"
      style={{ transform: tilt }}
    />,
    poster
  );
}

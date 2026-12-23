"use client";

import * as React from "react";
import { StageArt } from "@/flavors/runout/components/art/stage-art";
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
 * Loaded after idle; once the scene is live it steps aside.
 */
export function PosterSwap({ slot }: { slot: HTMLElement }) {
  const poster = slot.querySelector<HTMLElement>("[data-scene-poster]");
  const releases = React.useMemo(
    () => decodeBoard(slot.dataset.sceneBoard ?? null)?.releases ?? [],
    [slot]
  );
  const [shown, setShown] = React.useState<StageRelease | null>(null);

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
    poster.toggleAttribute("data-swapped", shown !== null);
    return () => poster.removeAttribute("data-swapped");
  }, [poster, shown]);

  if (!poster || !shown) return null;
  return createPortal(
    <StageArt
      key={shown.key}
      spec={shown}
      className="poster-swap absolute inset-0 size-full"
      style={{ transform: tilt }}
    />,
    poster
  );
}

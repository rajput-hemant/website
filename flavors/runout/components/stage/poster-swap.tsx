"use client";

import * as React from "react";
import {
  StageArt,
  type GripState,
} from "@/flavors/runout/components/art/stage-art";
import {
  deckStore,
  setPlaying,
  setSide,
  useDeck,
} from "@/flavors/runout/lib/deck";
import {
  decodeBoard,
  releaseItem,
  releaseKeyOf,
  stageTilt,
  type StageRelease,
} from "@/flavors/runout/lib/stage";
import { createPortal } from "react-dom";

import { sceneStore, useSceneStore } from "@/lib/scene/store";

const tilt = stageTilt();

/**
 * The tonearm's grip on the still, as the drawing shows it: at rest,
 * pointed at (a mouse or pen over it) or held (pressed, until released
 * anywhere, cancelled, or a move comes in with no button down).
 */
function useGrip(slot: HTMLElement): GripState {
  const [grip, setGrip] = React.useState<GripState>("rest");
  React.useEffect(() => {
    const el = slot.querySelector<HTMLElement>("[data-needle-surface]");
    if (!el) return;
    let held = false;
    let over = false;
    const show = () => setGrip(held ? "held" : over ? "hover" : "rest");
    const enter = (event: PointerEvent) => {
      over = event.pointerType !== "touch";
      show();
    };
    const leave = () => {
      over = false;
      show();
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !el.hasAttribute("data-armed")) return;
      held = true;
      show();
    };
    const up = (event: PointerEvent) => {
      if (!held) return;
      held = false;
      over = event.pointerType !== "touch" && el.matches(":hover");
      show();
    };
    const move = (event: PointerEvent) => {
      if (held && event.buttons === 0) up(event);
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [slot]);
  return grip;
}

/**
 * The still answers hover too. With no live scene (reduced motion, no
 * WebGL, 3D off, or before it starts) pointing at or focusing a release
 * draws that release's still over the slot's own, and the caption follows
 * it, as the live record would. The last pick stays, as it does live.
 * The deck answers too: turning over shows the other side, and taking the
 * tonearm (or reading the notes) sets the drawn stylus on that track's
 * band. Play sets the stylus down and, with motion on, turns the record
 * by CSS for as long as a live play may last; pointing at the tonearm's
 * grip lights the arm, and taking it lifts it. Loaded after idle; once the
 * scene is live it steps aside and nothing on the still moves.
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
  const playing = useDeck((deck) => deck.playing);
  const live = useSceneStore((s) => s.live);
  const grip = useGrip(slot);
  const moved = side !== "A" || needle !== null || playing || grip !== "rest";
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
      playing={playing}
      spin={playing && !live}
      grip={live ? "rest" : grip}
      onSpinEnd={() => setPlaying(false)}
      className="poster-swap absolute inset-0 size-full"
      style={{ transform: tilt }}
    />,
    poster
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { PosterFrame } from "@/flavors/maquette/components/site/scene-poster";
import {
  SceneSlot,
  type Pin,
} from "@/flavors/maquette/components/site/scene-slot";
import {
  encodeBoard,
  tableBoard,
  type Material,
} from "@/flavors/maquette/lib/model";
import { modelStore, pickItem } from "@/flavors/maquette/lib/model-store";

import { motionOn } from "@/lib/scene/clock";

/** One card or test block on the table, as the page describes it. */
export type ReviewItem = {
  /** The block's id, the same as its list entry's `data-scene-item`. */
  id: string;
  /** Its number on the pin. */
  n: number;
  /** Its name on the pin when it is pointed at, focused or picked. */
  name: string;
  material: Material;
  storeys: number;
  /** Where picking it goes; without one, picking brings its list entry into view. */
  href?: string;
};

/** How long a picked entry keeps its mark, ms. */
const MARK = 1600;

/** Brings the list entry for `id` into view and focus, marked a moment. */
function showEntry(id: string) {
  const el = document.querySelector<HTMLElement>(
    `[data-scene-item="${CSS.escape(id)}"]`
  );
  if (!el) return;
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
  el.scrollIntoView({
    block: "center",
    behavior: motionOn() ? "smooth" : "auto",
  });
  el.setAttribute("data-picked", "");
  window.setTimeout(() => el.removeAttribute("data-picked"), MARK);
}

/**
 * A review table: the page's cards (Ask), test blocks (Lab) or sample
 * boards (About) set out on a
 * site of their own, as cards are pinned to a model at a crit. Each stands
 * in its material and carries a numbered pin; pointing at or focusing its
 * entry in the list lifts it, and clicking it on the model picks it: a
 * test opens, a card's thread comes into view and takes focus. The live
 * scene ray-casts the click; the drawing finds the block under the
 * pointer. The list is the control; the click is a shortcut.
 */
export function ReviewTable({
  route,
  items,
  size,
  label,
  hint,
  named = false,
  stageClassName,
  frames,
  legend,
}: {
  route: "ask" | "lab" | "about";
  items: readonly ReviewItem[];
  size: { cols: number; rows: number };
  label: string;
  hint: string;
  /** Pins show their names at rest (a few tests); cards show only numbers. */
  named?: boolean;
  stageClassName?: string;
  /** The stage's aspects as numbers, for the server's poster (SceneSlot `frames`). */
  frames?: readonly PosterFrame[];
  legend?: React.ReactNode;
}) {
  const router = useRouter();
  const board = encodeBoard(tableBoard(items, size));
  const pins: Pin[] = items.map(({ id, n, name }) => ({ id, n, name, named }));
  const byId = React.useRef(new Map<string, ReviewItem>());
  React.useEffect(() => {
    byId.current = new Map(items.map((item) => [item.id, item]));
  }, [items]);

  // A pick from the scene or the drawing: open the test, or show the card.
  React.useEffect(() => {
    // A pick left from another page is old news.
    modelStore.setState({ picked: null });
    return modelStore.subscribe((state, before) => {
      const picked = state.picked;
      if (!picked || picked === before.picked) return;
      const item = byId.current.get(picked.id);
      if (!item) return;
      if (item.href) router.push(item.href);
      else showEntry(item.id);
    });
  }, [router]);

  // The drawing's clicks: the live scene takes its own.
  const stage = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const click = (e: MouseEvent) => {
      if (el.querySelector("[data-scene-live]")) return;
      if (
        e.target instanceof Element &&
        e.target.closest("a, button, input, [data-inspect-control]")
      )
        return;
      for (const hit of document.elementsFromPoint(e.clientX, e.clientY)) {
        const id = hit
          .closest<SVGGElement>("[data-mq-block]")
          ?.getAttribute("data-mq-block");
        if (id) {
          pickItem(id);
          return;
        }
      }
    };
    el.addEventListener("click", click);
    return () => el.removeEventListener("click", click);
  }, []);

  return (
    <div className="grid gap-3">
      <div ref={stage} className="cursor-pointer">
        <SceneSlot
          route={route}
          board={board}
          pins={pins}
          label={label}
          hint={hint}
          {...(stageClassName !== undefined && { stageClassName })}
          {...(frames !== undefined && { frames })}
        />
      </div>
      {legend}
    </div>
  );
}

"use client";

import * as React from "react";
import { SceneSlot } from "@/flavors/maquette/components/site/scene-slot";
import { buttonClass } from "@/flavors/maquette/components/ui/button";
import {
  DEFAULT_SITE,
  dropBoard,
  encodeBoard,
} from "@/flavors/maquette/lib/model";
import {
  clearDrops,
  dropBlock,
  MAX_DROPS,
  modelStore,
  useModel,
} from "@/flavors/maquette/lib/model-store";
import { bayAt, boundsOf, CARD } from "@/flavors/maquette/lib/scene/axo";
import { fitView, unproject } from "@/flavors/maquette/lib/scene/camera";
import { poses } from "@/flavors/maquette/lib/scene/poses";

/** Where the keyboard's blocks go, in turn: spread over the site, clear of each other. */
const SPOTS: readonly { i: number; j: number }[] = [
  { i: 7, j: 4 },
  { i: 3, j: 2 },
  { i: 11, j: 6 },
  { i: 4, j: 7 },
  { i: 11, j: 2 },
];

/**
 * The 404's cleared site, where a visitor may set foam blocks down: a click
 * on the plinth drops one where it lands (the live scene ray-casts it; the
 * drawing works it out through the same camera), five at most, the oldest
 * lifted away for a sixth. The button does the same from the keyboard.
 */
export function DropSite() {
  const drops = useModel((s) => s.drops);
  const board = encodeBoard(dropBoard(drops));
  // A fresh visit to the 404 starts with a bare site.
  React.useEffect(() => () => clearDrops(), []);

  const stage = React.useRef<HTMLDivElement>(null);
  function onClick(e: MouseEvent) {
    const host = stage.current;
    const slot = host?.querySelector("[data-scene-slot]");
    // The live scene takes its own clicks.
    if (!slot || slot.querySelector("[data-scene-live]")) return;
    if (
      e.target instanceof Element &&
      e.target.closest("a, button, input, [data-inspect-control]")
    )
      return;
    const r = slot.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const pose = poses.notfound;
    const view = fitView(
      boundsOf(dropBoard(modelStore.getState().drops)),
      pose.yaw,
      pose.pitch,
      r.width / r.height
    );
    const at = unproject(
      view,
      r.width,
      r.height,
      e.clientX - r.left,
      e.clientY - r.top,
      CARD
    );
    const bay = at ? bayAt(DEFAULT_SITE, at.x, at.z) : null;
    if (bay) dropBlock(bay.i, bay.j);
  }

  React.useEffect(() => {
    const el = stage.current;
    if (!el) return;
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, []);

  const next = SPOTS[(drops.at(-1)?.n ?? 0) % SPOTS.length] ?? { i: 7, j: 4 };

  return (
    <div className="grid gap-3">
      {/* A click on the site is a shortcut; the button below is the control. */}
      <div ref={stage} className="cursor-crosshair">
        <SceneSlot
          route="notfound"
          board={board}
          label={
            drops.length === 0
              ? "Site cleared"
              : `${drops.length} foam ${drops.length === 1 ? "block" : "blocks"} set down`
          }
          hint="Click the site to set a foam block down · drag to turn it"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => dropBlock(next.i, next.j)}
          className={buttonClass({ variant: "outline", size: "sm" })}
        >
          Set a block down
        </button>
        <button
          type="button"
          onClick={clearDrops}
          disabled={drops.length === 0}
          className={buttonClass({ variant: "quiet", size: "sm" })}
        >
          Clear the site
        </button>
        <p aria-live="polite" className="num">
          {drops.length} of {MAX_DROPS} blocks
        </p>
      </div>
    </div>
  );
}

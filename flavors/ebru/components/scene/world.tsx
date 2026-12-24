import * as React from "react";
import { setKept } from "@/flavors/ebru/lib/marbling/kept";
import {
  recipeState,
  setRecipe,
} from "@/flavors/ebru/lib/marbling/recipe-store";
import { useFrame, useThree, type RootState } from "@react-three/fiber";

import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { drawLift } from "../lift/lift-bus";
import { createBathWorld } from "./bath-world";

/**
 * The bath, drawn in the stage's slot. Subscriptions attach on mount and
 * detach (freeing the GPU side) on cleanup, so a remount starts clean.
 * When the reader pulls their sheet, that frame is drawn once more, flat,
 * and copied off the canvas in the same task (no preserved buffer needed);
 * the same copy is laid in the poster beneath before the page prints;
 * when the bath stills after the reader worked it, the frame is copied as
 * it is lit, kept for the poster should the bath go still for good.
 */
export function World() {
  const [world] = React.useState(createBathWorld);
  const getState = useThree((s) => s.get);
  React.useEffect(() => {
    world.attach();
    return world.detach;
  }, [world]);
  // Paper: the posters under the live bath are pulled whole before the
  // page prints (`sheet-canvas.tsx`), the sheet as the book keeps it,
  // never the bath half made or held at a step. Only once the reader has
  // worked the bath is its frame what paper wants: then it is copied
  // into the posters, flat, in the same task, over whatever they hold.
  React.useEffect(() => {
    const toPaper = () => {
      const { taken, empty } = recipeState();
      if (!taken || empty || !world.inspect().built) return;
      const posters = document.querySelectorAll<HTMLCanvasElement>(
        "canvas[data-poster]"
      );
      if (posters.length === 0) return;
      world.flat(true);
      const copy = copyFrame(getState());
      world.flat(false);
      redraw(getState());
      if (!copy) return;
      for (const canvas of posters) {
        canvas.width = copy.width;
        canvas.height = copy.height;
        canvas.getContext("2d")?.drawImage(copy, 0, 0);
        canvas.dataset.pulled = "live";
      }
    };
    const print = window.matchMedia("print");
    const onMedia = (e: MediaQueryListEvent) => {
      if (e.matches) toPaper();
    };
    window.addEventListener("beforeprint", toPaper);
    print.addEventListener("change", onMedia);
    return () => {
      window.removeEventListener("beforeprint", toPaper);
      print.removeEventListener("change", onMedia);
    };
  }, [world, getState]);
  useFrame((state, delta) => {
    world.frame(
      state.size.width * state.viewport.dpr,
      state.size.height * state.viewport.dpr,
      delta,
      state.gl
    );
    // The lifted sheet on a project page is drawn by this session too,
    // before the bath (which then covers the whole canvas).
    drawLift(state.gl, delta);
    const pull = world.takeCapture();
    const keep = world.takeKeep();
    if (!pull && !keep) return;
    // A pull is copied flat (the sheet as it would dry); kept work as lit.
    if (pull) world.flat(true);
    const copy = copyFrame(state);
    if (pull) {
      world.flat(false);
      redraw(state);
    }
    if (!copy) return;
    copy.toBlob((blob) => {
      if (!blob) return;
      if (pull) {
        const before = recipeState().pulled;
        setRecipe({
          pulled: URL.createObjectURL(blob),
          aspect: copy.width / copy.height,
        });
        if (before) URL.revokeObjectURL(before);
      }
      if (keep)
        setKept({
          url: URL.createObjectURL(blob),
          aspect: copy.width / copy.height,
          index: keep.index,
        });
    }, "image/png");
  });
  return (
    <>
      <primitive object={world.root} />
      <SceneMonitor />
    </>
  );
}

/** Draws the scene to the screen once more (outside any render target). */
function redraw(state: RootState) {
  const target = state.gl.getRenderTarget();
  state.gl.setRenderTarget(null);
  state.gl.render(state.scene, state.camera);
  state.gl.setRenderTarget(target);
}

/**
 * Draws the scene and copies the bath off the canvas in the same task (no
 * preserved buffer needed). The bath is drawn at the canvas's lower left
 * (the whole canvas when it is the stage's own; a corner of it when the
 * session shares one).
 */
function copyFrame(state: RootState): HTMLCanvasElement | null {
  redraw(state);
  const source = state.gl.domElement;
  const w = Math.min(
    source.width,
    Math.round(state.size.width * state.viewport.dpr)
  );
  const h = Math.min(
    source.height,
    Math.round(state.size.height * state.viewport.dpr)
  );
  if (w < 1 || h < 1) return null;
  const copy = document.createElement("canvas");
  copy.width = w;
  copy.height = h;
  copy
    .getContext("2d")
    ?.drawImage(source, 0, source.height - h, w, h, 0, 0, w, h);
  return copy;
}

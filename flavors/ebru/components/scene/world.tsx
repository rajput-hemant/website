import * as React from "react";
import { setKept } from "@/flavors/ebru/lib/marbling/kept";
import {
  recipeState,
  setRecipe,
} from "@/flavors/ebru/lib/marbling/recipe-store";
import { useFrame } from "@react-three/fiber";

import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { drawLift } from "../lift/lift-bus";
import { createBathWorld } from "./bath-world";

/**
 * The bath, drawn in the stage's slot. Subscriptions attach on mount and
 * detach (freeing the GPU side) on cleanup, so a remount starts clean.
 * When the reader pulls their sheet, that frame is drawn once more, flat,
 * and copied off the canvas in the same task (no preserved buffer needed);
 * when the bath stills after the reader worked it, the frame is copied as
 * it is lit, kept for the poster should the bath go still for good.
 */
export function World() {
  const [world] = React.useState(createBathWorld);
  React.useEffect(() => {
    world.attach();
    return world.detach;
  }, [world]);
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
    const target = state.gl.getRenderTarget();
    state.gl.setRenderTarget(null);
    state.gl.render(state.scene, state.camera);
    // The bath is drawn at the canvas's lower left (the whole canvas when
    // it is the stage's own; a corner of it when the session shares one).
    const source = state.gl.domElement;
    const w = Math.min(
      source.width,
      Math.round(state.size.width * state.viewport.dpr)
    );
    const h = Math.min(
      source.height,
      Math.round(state.size.height * state.viewport.dpr)
    );
    const copy = document.createElement("canvas");
    copy.width = w;
    copy.height = h;
    copy
      .getContext("2d")
      ?.drawImage(source, 0, source.height - h, w, h, 0, 0, w, h);
    state.gl.setRenderTarget(target);
    if (pull) {
      world.flat(false);
      state.gl.setRenderTarget(null);
      state.gl.render(state.scene, state.camera);
      state.gl.setRenderTarget(target);
    }
    copy.toBlob((blob) => {
      if (!blob) return;
      if (pull) {
        const before = recipeState().pulled;
        setRecipe({ pulled: URL.createObjectURL(blob), aspect: w / h });
        if (before) URL.revokeObjectURL(before);
      }
      if (keep)
        setKept({
          url: URL.createObjectURL(blob),
          aspect: w / h,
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

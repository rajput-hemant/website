import * as React from "react";
import { isBending, onBending } from "@/flavors/fiducial/lib/chamber/bend";
import { isReconBoard } from "@/flavors/fiducial/lib/chamber/model";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera, type Group } from "three";
import { useStore } from "zustand";

import { sceneStore } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { createChamberWorld } from "./chamber-world";
import { createReconWorld } from "./recon-world";

type Drawable = {
  root: Group;
  attach: () => void;
  detach: () => void;
  frame: (
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dt: number,
    dpr?: number
  ) => void;
};

/** Mounts one world: subscriptions on mount, every GPU resource freed on cleanup. */
function Drawn({ create }: { create: () => Drawable }) {
  const [world] = React.useState(create);
  React.useEffect(() => {
    world.attach();
    return world.detach;
  }, [world]);
  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      world.frame(
        state.camera,
        state.size.width,
        state.size.height,
        delta,
        state.viewport.dpr
      );
    }
  });
  return <primitive object={world.root} />;
}

/**
 * What the slot shows: the chamber with every event (the plate), or one
 * event alone in three dimensions (a project page's reconstruction), as
 * the page's board asks.
 */
export function World() {
  const recon = useStore(sceneStore, (s) => isReconBoard(s.board));
  // A bend restepping the tracks is the gesture's cost, a short burst: the
  // sampler is held through it and starts afresh once the field relaxes,
  // so a weak GPU is judged on the plate, not on the bend.
  const bending = React.useSyncExternalStore(onBending, isBending, () => false);
  return (
    <>
      {recon ? (
        <Drawn key="recon" create={createReconWorld} />
      ) : (
        <Drawn key="plate" create={createChamberWorld} />
      )}
      <SceneMonitor paused={bending} />
    </>
  );
}

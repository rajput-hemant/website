import * as React from "react";
import { PLATE_H, PLATE_W } from "@/flavors/almanac/lib/plate";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";

import { useSceneSlot } from "@/lib/scene/session";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { createSkyWorld, type LabelSink } from "./sky-world";

/** The label layer beside the slot host (scene-loader.tsx renders it). */
const layerOf = (host: HTMLElement | undefined) =>
  host?.parentElement?.querySelector<HTMLElement>("[data-sky-labels]") ?? null;

/** The celestial sphere, seen from its centre: view 0 of the session canvas. */
export function World() {
  const slot = useSceneSlot();
  const [world] = React.useState(() => {
    const labels: LabelSink = (project, sky, selected) => {
      const layer = layerOf(slot?.current);
      if (!layer) return;
      // The poster sets each name 34 plate units under its figure.
      const below =
        34 *
        Math.max(layer.clientWidth / PLATE_W, layer.clientHeight / PLATE_H);
      for (const el of layer.children) {
        if (!(el instanceof HTMLElement)) continue;
        const c = sky.constellations[Number(el.dataset.con)];
        const centre = c ? project(c.centre) : null;
        if (!c || !centre) {
          el.hidden = true;
          continue;
        }
        let low = centre.y;
        for (const s of c.stars) {
          const p = project(s);
          if (p) low = Math.max(low, p.y);
        }
        el.hidden = false;
        el.style.transform = `translate(${Math.round(centre.x)}px, ${Math.round(low + below)}px)`;
        el.toggleAttribute("data-selected", c.index === selected);
      }
      delete layer.dataset.moving;
    };
    const onSlew = () => {
      const layer = layerOf(slot?.current);
      if (layer) layer.dataset.moving = "";
    };
    return createSkyWorld({ labels, onSlew });
  });
  const size = useThree((s) => s.size);

  React.useEffect(() => {
    const detach = world.attach();
    return () => {
      detach();
      world.dispose();
    };
  }, [world]);

  React.useEffect(() => {
    world.relabel();
  }, [world, size.width, size.height]);

  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      world.frame(
        state.camera,
        state.size.width,
        state.size.height,
        state.viewport.dpr,
        delta
      );
    }
  });

  return (
    <>
      <primitive object={world.root} />
      <SceneMonitor />
    </>
  );
}

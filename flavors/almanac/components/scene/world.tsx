import * as React from "react";
import {
  placeLabels,
  PLATE_H,
  PLATE_W,
  type Box,
  type LabelSeed,
} from "@/flavors/almanac/lib/plate";
import { skyStore } from "@/flavors/almanac/lib/scene/sky-store";
import { formatMag } from "@/flavors/almanac/lib/sky";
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
      const width = layer.clientWidth;
      const height = layer.clientHeight;
      const scale = Math.max(width / PLATE_W, height / PLATE_H);
      const origin = layer.getBoundingClientRect();
      const corners =
        layer
          .closest("[data-scene-slot]")
          ?.querySelectorAll<HTMLElement>("[data-plate-corner]") ?? [];
      const reserved: Box[] = [];
      for (const el of corners) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        reserved.push({
          x0: r.left - origin.left - 4,
          y0: r.top - origin.top - 4,
          x1: r.right - origin.left + 4,
          y1: r.bottom - origin.top + 4,
        });
      }
      // Project first, then show the names in view, then measure them all.
      const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
      const shown: { el: HTMLElement; seed: Omit<LabelSeed, "w" | "h"> }[] = [];
      for (const el of layer.children) {
        if (!(el instanceof HTMLElement)) continue;
        const c = sky.constellations[Number(el.dataset.con)];
        const at = c ? c.stars.map((s) => project(s)) : [];
        for (const [a, z] of c ? c.edges : []) {
          const p = at[a];
          const q = at[z];
          if (p && q) lines.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y });
        }
        const seen = at.filter(
          (p): p is { x: number; y: number } =>
            p !== null && p.x > 0 && p.x < width && p.y > 0 && p.y < height
        );
        el.hidden = !c || !seen.length;
        if (!c || !seen.length) continue;
        const xs = seen.map((p) => p.x);
        const ys = seen.map((p) => p.y);
        const centre = project(c.centre);
        shown.push({
          el,
          seed: {
            con: c.index,
            cx: centre ? centre.x : (Math.min(...xs) + Math.max(...xs)) / 2,
            left: Math.min(...xs),
            right: Math.max(...xs),
            top: Math.min(...ys),
            bottom: Math.max(...ys),
          },
        });
      }
      const seeds = shown.map(({ el, seed }) => ({
        ...seed,
        w: el.offsetWidth,
        h: el.offsetHeight,
      }));
      const spots = new Map(
        placeLabels(seeds, {
          view: { x0: 0, y0: 0, x1: width, y1: height },
          gap: Math.max(6, 14 * scale),
          pad: 12,
          reserved,
          lines,
          selected,
        }).map((spot) => [spot.con, spot])
      );
      for (const { el, seed } of shown) {
        const spot = spots.get(seed.con);
        el.hidden = !spot;
        if (!spot) continue;
        el.style.transform = `translate(${Math.round(spot.x)}px, ${Math.round(spot.y)}px)`;
        el.toggleAttribute("data-selected", seed.con === selected);
      }
      // The magnitudes overlay: the chosen figure's stars, each marked.
      const mags =
        layer.parentElement?.querySelector<HTMLElement>("[data-sky-mags]");
      if (mags) {
        const chosen = sky.constellations[selected];
        const on = skyStore.getState().overlays.mags && chosen;
        const stars = on ? chosen.stars : [];
        while (mags.children.length < stars.length) {
          mags.append(document.createElement("span"));
        }
        Array.from(mags.children).forEach((el, i) => {
          if (!(el instanceof HTMLElement)) return;
          const star = stars[i];
          const at = star ? project(star) : null;
          el.hidden =
            !star ||
            !at ||
            at.x < 0 ||
            at.x > width ||
            at.y < 0 ||
            at.y > height;
          if (!star || !at || el.hidden) return;
          el.textContent = formatMag(star.mag);
          el.style.transform = `translate(${Math.round(at.x + 8)}px, ${Math.round(at.y - 8)}px)`;
        });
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

import * as React from "react";
import {
  cornerBoxes,
  labelWidth,
  placeLabels,
  PLATE_H,
  PLATE_VIEWS,
  PLATE_W,
  plateLabelRoom,
  starPoints,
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
  // The slot can change size with the window unchanged (the frontispiece
  // stepping outside and back): the names follow it too. The layer the
  // names were last set in is watched; a new page's layer replaces it.
  const [sizer] = React.useState(() => {
    let watched: Element | null = null;
    let fresh = true;
    let onResize = () => {};
    let timer = 0;
    const observer = new ResizeObserver(() => {
      // Observing reports the size at once: that is not a change.
      if (fresh) {
        fresh = false;
        return;
      }
      // The view re-reads its size a frame after the slot's: the names
      // are set once it has, when the resize has paused.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => onResize(), 160);
    });
    return {
      watch(layer: Element) {
        if (layer === watched) return;
        observer.disconnect();
        watched = layer;
        fresh = true;
        observer.observe(layer);
      },
      follow(next: () => void) {
        onResize = next;
      },
      disconnect() {
        window.clearTimeout(timer);
        observer.disconnect();
      },
    };
  });
  const [world] = React.useState(() => {
    const labels: LabelSink = (projectInView, sky, selected, frame) => {
      const layer = layerOf(slot?.current);
      if (!layer) return;
      sizer.watch(layer);
      const width = layer.clientWidth;
      const height = layer.clientHeight;
      // The view's size can lag the slot's after the slot alone resizes
      // (stepping outside): the projection is the same at the same aspect,
      // so its points scale to the slot as it is now.
      const sx = width / Math.max(1, frame.width);
      const sy = height / Math.max(1, frame.height);
      const project: typeof projectInView = (v) => {
        const p = projectInView(v);
        return p ? { x: p.x * sx, y: p.y * sy } : null;
      };
      // The names are set as the poster sets them, in plate units, so a
      // name stands in the same place on both: the sky covers the slot as
      // the poster's drawing does (sliced, centred), and the names take
      // the poster's size for this cut of the plate.
      const scale = Math.max(width / PLATE_W, height / PLATE_H);
      const ox = (width - PLATE_W * scale) / 2;
      const oy = (height - PLATE_H * scale) / 2;
      const toUnits = (p: { x: number; y: number }) => ({
        x: (p.x - ox) / scale,
        y: (p.y - oy) / scale,
      });
      const key = matchMedia("(width >= 40rem)").matches ? "wide" : "square";
      const cut = PLATE_VIEWS[key];
      const size = cut.size;
      layer.style.setProperty("--sky-label", `${(size * scale).toFixed(2)}px`);
      // What of the plate is in view: the poster's cut, as far as it shows.
      const seenBox: Box = {
        x0: Math.max(cut.view.x0, -ox / scale),
        y0: Math.max(cut.view.y0, -oy / scale),
        x1: Math.min(cut.view.x1, (width - ox) / scale),
        y1: Math.min(cut.view.y1, (height - oy) / scale),
      };
      const cornerEls = [
        ...(layer
          .closest("[data-scene-slot]")
          ?.querySelectorAll<HTMLElement>("[data-plate-corner]") ?? []),
      ];
      const text = (i: number) => cornerEls[i]?.textContent ?? "";
      const reserved = cornerBoxes(
        { tl: text(0), tr: text(1), bl: text(2), br: text(3) },
        seenBox,
        cut.unitsPerPx,
        key === "wide"
      );
      const inView = (p: { x: number; y: number }) =>
        p.x > seenBox.x0 &&
        p.x < seenBox.x1 &&
        p.y > seenBox.y0 &&
        p.y < seenBox.y1;
      // Project first, then show the names in view.
      const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
      const points: { x: number; y: number }[] = [];
      const shown: { el: HTMLElement; seed: LabelSeed }[] = [];
      for (const el of layer.children) {
        if (!(el instanceof HTMLElement)) continue;
        const c = sky.constellations[Number(el.dataset.con)];
        const at = c
          ? c.stars.map((s) => {
              const p = project(s);
              return p ? toUnits(p) : null;
            })
          : [];
        for (const [a, z] of c ? c.edges : []) {
          const p = at[a];
          const q = at[z];
          if (p && q) lines.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y });
        }
        const seen = at.filter(
          (p): p is { x: number; y: number } => p !== null && inView(p)
        );
        points.push(...seen);
        el.hidden = !c || !seen.length;
        if (!c || !seen.length) continue;
        const xs = seen.map((p) => p.x);
        const ys = seen.map((p) => p.y);
        const centre = project(c.centre);
        shown.push({
          el,
          seed: {
            con: c.index,
            cx: centre
              ? toUnits(centre).x
              : (Math.min(...xs) + Math.max(...xs)) / 2,
            left: Math.min(...xs),
            right: Math.max(...xs),
            top: Math.min(...ys),
            bottom: Math.max(...ys),
            w: labelWidth(c.name, size),
            h: size * 1.05,
          },
        });
      }
      const spots = new Map(
        placeLabels(
          shown.map(({ seed }) => seed),
          {
            ...plateLabelRoom(size),
            view: seenBox,
            reserved,
            lines: [...lines, ...starPoints(points)],
            selected,
          }
        ).map((spot) => [spot.con, spot])
      );
      for (const { el, seed } of shown) {
        const spot = spots.get(seed.con);
        el.hidden = !spot;
        if (!spot) continue;
        const x = spot.x * scale + ox;
        const y = spot.y * scale + oy;
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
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

  React.useEffect(() => {
    sizer.follow(() => world.relabel());
    return () => sizer.disconnect();
  }, [world, sizer]);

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

"use client";

import type { PlateView } from "@/flavors/lens/lib/scene/plate";

import { useSceneStore } from "@/lib/scene/store";

import { PlateFace } from "./plate-face";

export type { PlateView };

/**
 * The plate on the bench: type set on the ground, behind the glass. The
 * scene photographs this element whenever it changes, so what the glass
 * refracts is always exactly what is printed here. Pointing at or focusing
 * a project elsewhere on the page (a `data-scene-item`) swaps in its plate.
 * Decorative: every word here is also in the page.
 */
export function Plate({
  base,
  plates = [],
}: {
  base: PlateView;
  plates?: readonly PlateView[];
}) {
  const hovered = useSceneStore((s) => s.hovered);
  const view = plates.find((plate) => plate.id === hovered) ?? base;
  return (
    <div
      aria-hidden
      data-lens-plate
      data-plate-id={view.id}
      data-plate-form={view.form}
      data-plate-glass={view.glass}
      data-plate-stretch={view.fit?.stretch ?? 1}
      data-plate-kind={view.kind}
      className="plate"
    >
      <PlateFace view={view} photographed />
    </div>
  );
}

"use client";

import { titleFit, type PlateView } from "@/flavors/lens/lib/scene/plate";
import { cssVars } from "@/flavors/lens/lib/utils";

import { useSceneStore } from "@/lib/scene/store";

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
      className="plate"
    >
      <span className="plate-axis" data-plate-rule />
      <span className="plate-scale" data-plate-scale />
      <div className="flex items-start justify-between gap-4">
        <span data-plate-text className="micro">
          {view.kicker}
        </span>
        <span data-plate-text className="micro normal-case">
          {view.readout}
        </span>
      </div>
      <div className="grid place-items-center">
        <span
          data-plate-text
          style={cssVars({ "--fit": String(titleFit(view.title)) })}
          className="plate-title"
        >
          {view.title}
        </span>
      </div>
      <div className="flex items-end justify-between gap-4">
        <span data-plate-text className="micro">
          {view.left}
        </span>
        <span data-plate-text className="micro">
          {view.right}
        </span>
      </div>
    </div>
  );
}

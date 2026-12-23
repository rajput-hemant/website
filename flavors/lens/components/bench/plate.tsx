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
      {/* Every text box spans its share of the plate, and each is keyed to
          the plate shown, so swapping a plate in mounts new words rather
          than moving old ones: no layout shift. */}
      <div className="grid grid-cols-2 items-start gap-4">
        <span key={`${view.id}-kicker`} data-plate-text className="micro">
          {view.kicker}
        </span>
        <span
          key={`${view.id}-readout`}
          data-plate-text
          className="text-right micro normal-case"
        >
          {view.readout}
        </span>
      </div>
      <div className="flex items-center">
        <span
          key={`${view.id}-title`}
          data-plate-text
          style={cssVars({ "--fit": String(titleFit(view.title)) })}
          className="plate-title flex w-full items-center justify-center self-stretch"
        >
          {view.title}
        </span>
      </div>
      <div className="grid grid-cols-2 items-end gap-4">
        <span key={`${view.id}-left`} data-plate-text className="micro">
          {view.left}
        </span>
        <span
          key={`${view.id}-right`}
          data-plate-text
          className="text-right micro"
        >
          {view.right}
        </span>
      </div>
    </div>
  );
}

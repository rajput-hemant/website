"use client";

import type { PlateView } from "@/flavors/lens/lib/scene/plate";

import { useSceneStore } from "@/lib/scene/store";

import { PlateMatter } from "./plate-matter";
import { PlateTitle } from "./plate-title";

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
      <PlateMatter
        key={`${view.id}-matter`}
        lines={view.lines}
        addresses={view.addresses}
        stretch={view.fit?.stretch ?? 1}
        photographed
      />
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
      {/* The title sits on the bench's centre, where the glass is centred. */}
      <div />
      <div className="plate-centre absolute inset-0 flex items-center justify-center">
        <PlateTitle key={`${view.id}-title`} view={view} photographed />
      </div>
      {/* The foot is one line: the readout on the right keeps its width,
          the glass on the left takes the rest. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <span
          key={`${view.id}-left`}
          data-plate-text
          className="truncate micro"
        >
          {view.left}
        </span>
        <span
          key={`${view.id}-right`}
          data-plate-text
          className="text-right micro whitespace-nowrap"
        >
          {view.right}
        </span>
      </div>
    </div>
  );
}

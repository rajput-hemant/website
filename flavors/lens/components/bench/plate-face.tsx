import type { PlateView } from "@/flavors/lens/lib/scene/plate";

import { PlateMatter } from "./plate-matter";
import { PlateTitle } from "./plate-title";

/**
 * Everything printed on one plate: the matter under the glass, the axis
 * and its scale, the micro type at its corners and the title. The bench's
 * own plate is `photographed` (marked for the scene to draw); the drawn
 * glass sets an unmarked copy of the same face, magnified, so whatever the
 * glass is carried over reads through it as it does through the live one.
 */
export function PlateFace({
  view,
  photographed = false,
}: {
  view: PlateView;
  photographed?: boolean;
}) {
  const mark = (name: string) => (photographed ? { [name]: "" } : {});
  return (
    <>
      <PlateMatter
        key={`${view.id}-matter`}
        lines={view.lines}
        engraved={view.engraved}
        stretch={view.fit?.stretch ?? 1}
        photographed={photographed}
      />
      <span className="plate-axis" {...mark("data-plate-rule")} />
      <span className="plate-scale" {...mark("data-plate-scale")} />
      {/* Every text box spans its share of the plate, and each is keyed to
          the plate shown, so swapping a plate in mounts new words rather
          than moving old ones: no layout shift. */}
      <div className="grid grid-cols-2 items-start gap-4">
        <span
          key={`${view.id}-kicker`}
          {...mark("data-plate-text")}
          className="micro"
        >
          {view.kicker}
        </span>
        <span
          key={`${view.id}-readout`}
          {...mark("data-plate-text")}
          className="text-right micro normal-case"
        >
          {view.readout}
        </span>
      </div>
      {/* The title sits on the bench's centre, where the glass is centred. */}
      <div />
      <div className="plate-centre absolute inset-0 flex items-center justify-center">
        <PlateTitle
          key={`${view.id}-title`}
          view={view}
          photographed={photographed}
        />
      </div>
      {/* The foot is one line: the readout on the right keeps its width,
          the glass on the left takes the rest. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <span
          key={`${view.id}-left`}
          {...mark("data-plate-text")}
          className="truncate micro"
        >
          {view.left}
        </span>
        <span
          key={`${view.id}-right`}
          {...mark("data-plate-text")}
          className="text-right micro whitespace-nowrap"
        >
          {view.right}
        </span>
      </div>
    </>
  );
}

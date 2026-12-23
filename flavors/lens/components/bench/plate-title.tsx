import type { PlateView } from "@/flavors/lens/lib/scene/plate";
import { cssVars } from "@/flavors/lens/lib/utils";

/**
 * A plate's title as the bench sets it under the glass: one line or two,
 * sized (in the bench's cqmin) so that, magnified, it sits whole inside the
 * glass's clear aperture (`fitTitle`). `photographed` marks the lines the
 * scene draws into the plate and keeps clear of the glass's rim.
 */
export function PlateTitle({
  view,
  photographed = false,
}: {
  view: PlateView;
  photographed?: boolean;
}) {
  const lines = view.fit?.lines ?? [view.title];
  const size = view.fit?.size ?? 10;
  return (
    <span
      style={cssVars({ "--title-size": `${size}cqmin` })}
      className="plate-title"
    >
      {lines.map((line, i) => (
        <span
          key={`${i}-${line}`}
          className="plate-line"
          {...(photographed
            ? { "data-plate-text": "", "data-plate-title": "" }
            : {})}
        >
          {line}
        </span>
      ))}
    </span>
  );
}

import * as React from "react";
import { stemStyle } from "@/flavors/maquette/lib/scene/labels";
import { cn } from "@/flavors/maquette/lib/utils";

import { pad2 } from "@/lib/pad2";

/**
 * A piece that carries a numbered pin over the model. `named` pins show
 * their name at rest (the page's own pieces); the rest show their number
 * until their piece is pointed at, focused or lifted.
 */
export type Pin = { id: string; n: number; name: string; named?: boolean };

/** Where one pin stands on the stage, CSS pixels: its head's top left and how far it rose. */
export type PinPlace = {
  x: number;
  y: number;
  rise: number;
  lead: number;
  flip: boolean;
  on: boolean;
  terse: boolean;
};

/** The head is 24px; the stem runs from under it to the roof, 14px plus any rise. */
export const PIN_HEAD = 24;
export const PIN_STEM = 14;

const placeStyle = (place: PinPlace | undefined): React.CSSProperties =>
  place
    ? {
        transform: `translate(${place.x.toFixed(1)}px, ${(place.y - place.rise).toFixed(1)}px)`,
        opacity: 1,
      }
    : {};

/**
 * The pins over the model in two layers: every stem first, then every head
 * and name, so no stem ever crosses a label. The scene moves them each frame
 * it draws (`data-mq-pin`, `data-mq-stem`); the poster places them itself
 * through `places`. Below `sm` a name shows only while its piece is on.
 */
export function PinLayer({
  pins,
  places,
  className,
}: {
  pins: readonly Pin[];
  /** The poster's own placement; absent where the scene places the pins. */
  places?: ReadonlyMap<string, PinPlace>;
  className?: string;
}) {
  if (pins.length === 0) return null;
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-clip",
        className
      )}
    >
      {pins.map(({ id }) => {
        const place = places?.get(id);
        return (
          <span
            key={id}
            data-mq-stem={id}
            style={
              place
                ? {
                    ...stemStyle(place.x, place.y, place.rise, place.lead),
                    opacity: 1,
                  }
                : { height: `${PIN_STEM}px` }
            }
            className="absolute top-6 left-[11.5px] w-px origin-top bg-piece-edge opacity-0 will-change-transform"
          />
        );
      })}
      {pins.map(({ id, n, name, named }) => {
        const place = places?.get(id);
        return (
          <span
            key={id}
            data-mq-pin={id}
            data-named={named ? "" : undefined}
            data-on={place?.on ? "" : undefined}
            data-flip={place?.flip ? "" : undefined}
            data-terse={place?.terse ? "" : undefined}
            style={placeStyle(place)}
            className="mq-pin absolute top-0 left-0 h-6 w-6 opacity-0 will-change-transform data-[on]:z-10"
          >
            <b className="absolute top-0 left-0 z-1 grid size-6 place-items-center rounded-full border border-piece-edge bg-piece font-mono text-[10px] leading-none font-normal text-[#202326] shadow-[0_3px_8px_-4px_var(--color-shade)] transition-colors duration-(--duration-ui)">
              {pad2(n)}
            </b>
            <i className="absolute top-[3px] left-4.5 rounded-r-full bg-ground/90 py-0.5 pr-2 pl-2.5 font-display text-[0.75rem] leading-[1.15] font-medium whitespace-nowrap text-ink not-italic transition-colors duration-(--duration-ui)">
              {name}
            </i>
          </span>
        );
      })}
    </div>
  );
}

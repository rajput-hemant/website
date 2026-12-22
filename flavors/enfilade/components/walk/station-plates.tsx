"use client";

import * as React from "react";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import type { PlanWork, Station } from "@/flavors/enfilade/lib/scene/hall";
import { currentStop, onStop } from "@/flavors/enfilade/lib/scene/walk";

/**
 * A drawn room on the home walk. Home draws a dozen, so they render through
 * this client boundary: the page's RSC payload then carries each plate's few
 * props instead of its hundred polygons a second time. The server still
 * renders the SVG into the HTML, and hydration recomputes the same numbers.
 * Other pages draw one or two and keep the plate a server component, so its
 * code never reaches their bundles.
 */
export function WalkPlate(props: React.ComponentProps<typeof RoomPlate>) {
  return <RoomPlate {...props} />;
}

const entrance = () => "entrance";
const stopKey = () => String(currentStop());

/**
 * The walkthrough's drawn rooms, stacked in the stage. Only the room the
 * visitor stands in, the rooms either side and the one just left are drawn,
 * so the page carries two plates, not one per station; the next room is
 * already there at zero opacity when the walk reaches it, and crossfades in
 * (a cut with motion off).
 */
export function StationPlates({
  stations,
  works,
  prefix = "stage",
  tight = false,
  width,
  height,
}: {
  stations: readonly { key: string; station: Station }[];
  works: readonly PlanWork[];
  /** Keeps the plates' SVG ids apart when a page draws two sets (stage and phone band). */
  prefix?: string;
  /** The phone lens: a tight frame that lets the room crop at the sides. */
  tight?: boolean;
  width?: number;
  height?: number;
}) {
  const key = React.useSyncExternalStore(onStop, stopKey, entrance);
  const [shown, setShown] = React.useState(key);
  const [left, setLeft] = React.useState(key);
  if (shown !== key) {
    setLeft(shown);
    setShown(key);
  }
  const at = Math.max(
    0,
    stations.findIndex((entry) => entry.key === key)
  );

  return stations.map(({ key: plate, station }, i) =>
    Math.abs(i - at) <= 1 || plate === left ? (
      <div
        key={plate}
        data-shown={plate === key ? "" : undefined}
        className="station-plate absolute inset-0 data-shown:opacity-100"
      >
        <RoomPlate
          id={`${prefix}-${plate}`}
          tight={tight}
          {...(width !== undefined && { width })}
          {...(height !== undefined && { height })}
          station={station}
          works={works}
          focus={station.kind === "work" ? station.n : 0}
          className="size-full"
        />
      </div>
    ) : null
  );
}

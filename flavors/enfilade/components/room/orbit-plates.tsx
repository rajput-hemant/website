"use client";

import * as React from "react";
import { RoomPlate } from "@/flavors/enfilade/components/plates/room-plate";
import type { Side } from "@/flavors/enfilade/lib/gallery";
import type { PlanWork } from "@/flavors/enfilade/lib/scene/hall";
import { currentGuideStop, onOrbit } from "@/flavors/enfilade/lib/scene/orbit";

const first = () => 0;

/**
 * The room drawn from each guide stop: the poster under the live room, and
 * the whole picture on a phone, with motion off or without WebGL. Only the
 * stop the visitor is at and its neighbours are drawn; reaching a stop
 * crossfades its plate in (a cut with motion off), as the station plates do.
 */
export function OrbitPlates({
  n,
  side,
  angles,
  works,
  prefix,
  lean,
  tight = false,
  width,
  height,
}: {
  n: number;
  side: Side;
  angles: readonly number[];
  works: readonly PlanWork[];
  prefix: string;
  lean: number;
  tight?: boolean;
  width?: number;
  height?: number;
}) {
  const at = React.useSyncExternalStore(onOrbit, currentGuideStop, first);
  return angles.map((angle, i) =>
    Math.abs(i - at) <= 1 ? (
      <div
        key={i}
        data-shown={i === at ? "" : undefined}
        className="station-plate absolute inset-0 data-shown:opacity-100"
      >
        <RoomPlate
          id={`${prefix}-${i}`}
          station={{ kind: "orbit", n, side, angle, lean }}
          works={works}
          focus={n}
          tight={tight}
          {...(width !== undefined && { width })}
          {...(height !== undefined && { height })}
          className="size-full"
        />
      </div>
    ) : null
  );
}

"use client";

import * as React from "react";
import type { RoomPlate as RoomPlateType } from "@/flavors/enfilade/components/plates/room-plate";
import type { OrbitPlates as OrbitPlatesType } from "@/flavors/enfilade/components/room/orbit-plates";
import type { StationPlates as StationPlatesType } from "@/flavors/enfilade/components/walk/station-plates";

import { afterIdle } from "./after-idle";

/*
 * The drawn rooms, hydrated after idle. A plate is a few hundred polygons
 * the server has already drawn into the page. Drawn by a server component
 * its whole tree would reach the browser twice, once as HTML and once in
 * the page's RSC payload; drawn by these client boundaries the payload
 * carries only the few props they take. Their code (the projector, the
 * forms, the plate) is loaded behind `React.lazy` once the browser is idle,
 * so it is in no route's first load: until it arrives React leaves the
 * server's picture in place (a dehydrated Suspense boundary, no fallback
 * shown), then hydrates it without a change. Nothing on screen waits on it.
 */

const RoomPlateLazy = React.lazy(() =>
  afterIdle()
    .then(() => import("@/flavors/enfilade/components/plates/room-plate"))
    .then((m) => ({ default: m.RoomPlate }))
);

const StationPlatesLazy = React.lazy(() =>
  afterIdle()
    .then(() => import("@/flavors/enfilade/components/walk/station-plates"))
    .then((m) => ({ default: m.StationPlates }))
);

const OrbitPlatesLazy = React.lazy(() =>
  afterIdle()
    .then(() => import("@/flavors/enfilade/components/room/orbit-plates"))
    .then((m) => ({ default: m.OrbitPlates }))
);

/** One drawn room (`RoomPlate`), its code loaded after idle. */
export function Plate(props: React.ComponentProps<typeof RoomPlateType>) {
  return (
    <React.Suspense fallback={null}>
      <RoomPlateLazy {...props} />
    </React.Suspense>
  );
}

/** The walk's drawn rooms (`StationPlates`), their code loaded after idle. */
export function LazyStationPlates(
  props: React.ComponentProps<typeof StationPlatesType>
) {
  return (
    <React.Suspense fallback={null}>
      <StationPlatesLazy {...props} />
    </React.Suspense>
  );
}

/** A catalogue entry's drawn rooms (`OrbitPlates`), their code loaded after idle. */
export function LazyOrbitPlates(
  props: React.ComponentProps<typeof OrbitPlatesType>
) {
  return (
    <React.Suspense fallback={null}>
      <OrbitPlatesLazy {...props} />
    </React.Suspense>
  );
}

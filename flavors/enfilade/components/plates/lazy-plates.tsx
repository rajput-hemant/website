"use client";

import * as React from "react";
import type { RoomPlate as RoomPlateType } from "@/flavors/enfilade/components/plates/room-plate";

import { afterIdle } from "./after-idle";

/*
 * A drawn room whose code is in no route's first load, drawn into the page
 * by the server at once and reaching the browser once.
 *
 * - On the server the plate's module is loaded before anything renders
 *   (the top-level await below, a branch the browser build never takes),
 *   so the plate is drawn inline in the HTML like any server markup: no
 *   Suspense boundary, so nothing is streamed later or revealed after the
 *   first paint.
 * - In the browser a plate that came with the page is hydrated as opaque
 *   markup (`dangerouslySetInnerHTML`, which React leaves as the server
 *   wrote it), so hydration needs none of the plate's code and the page's
 *   RSC payload carries only the plate's few props, not its polygons.
 * - A plate first drawn in the browser (the walk reaching a new room, a
 *   client navigation) loads the code by `React.lazy`, warmed after idle.
 */

const server =
  typeof window === "undefined"
    ? await import("@/flavors/enfilade/components/plates/room-plate")
    : null;

const load = () => import("@/flavors/enfilade/components/plates/room-plate");

const RoomPlateLazy = React.lazy(() =>
  load().then((m) => ({ default: m.RoomPlate }))
);

const subscribe = () => () => {};
/** True while React hydrates the server's markup, false for a fresh mount. */
const useHydrating = () =>
  React.useSyncExternalStore(
    subscribe,
    () => false,
    () => true
  );

let warmed = false;

/** One drawn room (`RoomPlate`), its code kept out of the first load. */
export function Plate(props: React.ComponentProps<typeof RoomPlateType>) {
  const hydrating = useHydrating();
  // Decided once: a plate that came with the page stays the server's.
  const [kept] = React.useState(hydrating);
  React.useEffect(() => {
    if (warmed) return;
    warmed = true;
    // The next room the walk reaches is then drawn without a wait.
    void afterIdle(4000).then(load);
  }, []);
  if (server) {
    return (
      <div className="contents">
        <server.RoomPlate {...props} />
      </div>
    );
  }
  if (kept) {
    return (
      <div
        className="contents"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: "" }}
      />
    );
  }
  return (
    <div className="contents">
      <React.Suspense fallback={null}>
        <RoomPlateLazy {...props} />
      </React.Suspense>
    </div>
  );
}

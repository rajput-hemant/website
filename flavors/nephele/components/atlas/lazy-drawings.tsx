"use client";

import { opaque } from "./opaque";

/*
 * The drawn skies: the posters (some fifteen hundred drops on the home
 * page), the leaders and the plates' own skies. The server draws them into
 * the page; their code is in no route's first load and the RSC payload
 * carries the clouds' numbers, not the drops (see `opaque.tsx`).
 */

const drawn =
  typeof window === "undefined"
    ? await import("@/flavors/nephele/components/atlas/drawn")
    : null;
const drawing =
  typeof window === "undefined"
    ? await import("@/flavors/nephele/components/atlas/cloud-drawing")
    : null;

/** Every cloud on the page in one frame (`Poster`). */
export const LazyPoster = opaque(
  drawn?.Poster ?? null,
  () =>
    import("@/flavors/nephele/components/atlas/drawn").then((m) => m.Poster),
  "div"
);

/** Each cloud's axis and leaders (`Leaders`). */
export const LazyLeaders = opaque(
  drawn?.Leaders ?? null,
  () =>
    import("@/flavors/nephele/components/atlas/drawn").then((m) => m.Leaders),
  "div"
);

/** A plate's own sky (`PlateDrawing`), in the plate's inline sheet. */
export const LazyPlateDrawing = opaque(
  drawing?.PlateDrawing ?? null,
  () =>
    import("@/flavors/nephele/components/atlas/cloud-drawing").then(
      (m) => m.PlateDrawing
    ),
  "span"
);

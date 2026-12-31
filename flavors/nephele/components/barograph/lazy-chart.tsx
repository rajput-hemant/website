"use client";

import { opaque } from "@/flavors/nephele/components/atlas/opaque";

/*
 * The drum's chart, drawn by the server into every facet and hydrated as
 * opaque markup (see `atlas/opaque.tsx`): its code is in no first load and
 * the RSC payload carries the record once, not every facet's paths.
 */
const chart =
  typeof window === "undefined"
    ? await import("@/flavors/nephele/components/barograph/chart")
    : null;

export const LazyChart = opaque(
  chart?.Chart ?? null,
  () =>
    import("@/flavors/nephele/components/barograph/chart").then((m) => m.Chart),
  "g"
);

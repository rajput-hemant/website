"use client";

import { opaque } from "@/flavors/nephele/components/atlas/opaque";

/*
 * The jar's droplets, drawn by the server and hydrated as opaque markup
 * (see `atlas/opaque.tsx`): the RSC payload carries their numbers, not
 * some eight hundred elements again.
 */
const drops =
  typeof window === "undefined"
    ? await import("@/flavors/nephele/components/chamber/drops")
    : null;

export const LazyDrops = opaque(
  drops?.Drops ?? null,
  () =>
    import("@/flavors/nephele/components/chamber/drops").then((m) => m.Drops),
  "g"
);

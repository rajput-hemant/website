"use client";

import * as React from "react";

const DropSite = React.lazy(() =>
  import("./drop-site").then((m) => ({ default: m.DropSite }))
);

/**
 * The 404's site, loaded on its own. A not-found boundary's client code
 * ships with every page under it, so the model, its drawing and its store
 * load only when the 404 actually shows. The placeholder holds the stage's
 * box and the controls' row, so nothing moves when it arrives.
 */
export function LazyDropSite() {
  return (
    <React.Suspense
      fallback={
        <div aria-hidden className="grid gap-3">
          <div className="aspect-[16/10] w-full" />
          <div className="h-[1.75rem]" />
          <div className="min-h-11" />
        </div>
      }
    >
      <DropSite />
    </React.Suspense>
  );
}

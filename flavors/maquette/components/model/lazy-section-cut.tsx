"use client";

import * as React from "react";

const SectionCut = React.lazy(() =>
  import("./section-cut").then((m) => ({ default: m.SectionCut }))
);

const CutStrip = React.lazy(() =>
  import("./section-cut").then((m) => ({ default: m.CutStrip }))
);

/**
 * The project page's section and its phone strip, hydrated on their own:
 * the server's drawing of the cut piece is on screen from the first paint,
 * and the plane's controls, the drawing's code and the scene's loader
 * arrive in a chunk of their own after the page's first load, so the story
 * is readable and the page interactive without waiting for them. The
 * placeholders hold the boxes, so nothing moves when they arrive.
 */
export function LazySectionCut(props: React.ComponentProps<typeof SectionCut>) {
  return (
    <React.Suspense
      fallback={
        <div aria-hidden className="grid gap-4">
          <div className="aspect-[16/11] w-full max-sm:aspect-[6/5]" />
          <div className="h-[8.5rem]" />
        </div>
      }
    >
      <SectionCut {...props} />
    </React.Suspense>
  );
}

export function LazyCutStrip(props: React.ComponentProps<typeof CutStrip>) {
  return (
    <React.Suspense
      fallback={
        <div aria-hidden className={`h-[3.75rem] ${props.className ?? ""}`} />
      }
    >
      <CutStrip {...props} />
    </React.Suspense>
  );
}

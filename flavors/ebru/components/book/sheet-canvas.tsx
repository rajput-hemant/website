"use client";

import * as React from "react";
import type { CropName } from "@/flavors/ebru/lib/marbling/raster";
import { cn } from "@/flavors/ebru/lib/utils";

type Painter = typeof import("./painter");

let painter: Promise<Painter> | null = null;
const loadPainter = () => (painter ??= import("./painter"));

/** Sheets not yet pulled (never near the view): paper wants them all. */
const unpulled = new Map<HTMLCanvasElement, { pull: string; crop: CropName }>();

let printing = false;
function watchPrint() {
  if (printing) return;
  printing = true;
  window.addEventListener("beforeprint", () => {
    void loadPainter().then((p) => {
      for (const [canvas, job] of unpulled)
        p.enqueue(canvas, job.pull, job.crop);
      unpulled.clear();
      p.flush();
    });
  });
}

/**
 * A marbled sheet drawn in the browser from its pull (the project's data
 * as text): the painter pulls it once it comes near the view, at the
 * screen's density, and again if the sheet grows a good deal wider. Until
 * then (and with no script) the sheet's small pull from the server shows,
 * blurred soft (never as a mosaic), as its ground.
 */
export function SheetCanvas({
  pull,
  crop,
  preview,
  className,
}: {
  pull: string;
  crop: CropName;
  /** A data URL of the same sheet pulled small. */
  preview?: string | undefined;
  className?: string;
}) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    watchPrint();
    let painted = 0;
    let near = false;
    let gone = false;
    unpulled.set(canvas, { pull, crop });
    const queue = () => {
      const width = canvas.offsetWidth;
      if (!width || (painted && width < painted * 1.25)) return;
      painted = width;
      unpulled.delete(canvas);
      void loadPainter().then((p) => {
        if (!gone) p.enqueue(canvas, pull, crop);
      });
    };
    const seen = new IntersectionObserver(
      (entries) => {
        near = entries.some((e) => e.isIntersecting);
        if (near) queue();
      },
      // Well ahead of the view: a sheet is painted before a quick scroll
      // reaches it, so the small pull is seldom seen at all.
      { rootMargin: "1800px 0px" }
    );
    const sized = new ResizeObserver(() => {
      if (near) queue();
    });
    seen.observe(canvas);
    sized.observe(canvas);
    return () => {
      gone = true;
      unpulled.delete(canvas);
      seen.disconnect();
      sized.disconnect();
      void painter?.then((p) => p.dequeue(canvas));
    };
  }, [pull, crop]);
  return (
    <span
      aria-hidden
      data-crop={crop}
      className={cn("eb-pulled block", className)}
      style={preview ? { backgroundImage: `url(${preview})` } : undefined}
    >
      <canvas ref={ref} data-pulled className="block size-full" />
    </span>
  );
}

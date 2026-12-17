"use client";

import * as React from "react";
import type { CropName } from "@/flavors/ebru/lib/marbling/raster";
import { cn } from "@/flavors/ebru/lib/utils";

type Painter = typeof import("./painter");

let painter: Promise<Painter> | null = null;
const loadPainter = () => (painter ??= import("./painter"));

let printing = false;
function watchPrint() {
  if (printing) return;
  printing = true;
  window.addEventListener("beforeprint", () => {
    void loadPainter().then((p) => p.flush());
  });
}

/**
 * A marbled sheet drawn in the browser from its pull (the project's data
 * as text): the painter pulls it once it comes near the view, at the
 * screen's density, and again if the sheet grows a good deal wider. Until
 * then (and with no script) the sheet's small pull from the server shows,
 * softened, as its ground.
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
    const queue = () => {
      const width = canvas.getBoundingClientRect().width;
      if (!width || (painted && width < painted * 1.25)) return;
      painted = width;
      void loadPainter().then((p) => {
        if (!gone) p.enqueue(canvas, pull, crop);
      });
    };
    const seen = new IntersectionObserver(
      (entries) => {
        near = entries.some((e) => e.isIntersecting);
        if (near) queue();
      },
      { rootMargin: "600px 0px" }
    );
    const sized = new ResizeObserver(() => {
      if (near) queue();
    });
    seen.observe(canvas);
    sized.observe(canvas);
    return () => {
      gone = true;
      seen.disconnect();
      sized.disconnect();
      void painter?.then((p) => p.dequeue(canvas));
    };
  }, [pull, crop]);
  return (
    <span
      aria-hidden
      className={cn("eb-pulled block", className)}
      style={preview ? { backgroundImage: `url(${preview})` } : undefined}
    >
      <canvas ref={ref} data-pulled className="block size-full" />
    </span>
  );
}

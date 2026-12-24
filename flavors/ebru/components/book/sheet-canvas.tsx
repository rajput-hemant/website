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
  covered = false,
}: {
  pull: string;
  crop: CropName;
  /** A data URL of the same sheet pulled small. */
  preview?: string | undefined;
  className?: string;
  /**
   * The bath's poster: while the live bath lies over it (`data-eb-bath`
   * on the root) it is not pulled at all, which spares a slow GPU the
   * largest sheet on the page; it is pulled if the bath goes, and for
   * paper.
   */
  covered?: boolean;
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
    const bathOver = () =>
      covered && document.documentElement.dataset.ebBath !== undefined;
    const queue = () => {
      const width = canvas.offsetWidth;
      if (!width || (painted && width < painted * 1.25)) return;
      if (bathOver()) return;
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
    // The live bath arrived over a poster not yet pulled: it is left for
    // paper; the bath gone, it is pulled after all.
    const bath = covered
      ? new MutationObserver(() => {
          if (bathOver()) {
            // Already pulled ("gpu" or "script"): nothing to spare.
            const done = canvas.dataset.pulled;
            if (done === "gpu" || done === "script") return;
            painted = 0;
            unpulled.set(canvas, { pull, crop });
            void painter?.then((p) => p.dequeue(canvas));
          } else if (near) queue();
        })
      : null;
    bath?.observe(document.documentElement, {
      attributeFilter: ["data-eb-bath"],
    });
    return () => {
      gone = true;
      bath?.disconnect();
      unpulled.delete(canvas);
      seen.disconnect();
      sized.disconnect();
      void painter?.then((p) => p.dequeue(canvas));
    };
  }, [pull, crop, covered]);
  return (
    <span
      aria-hidden
      data-crop={crop}
      className={cn("eb-pulled block", className)}
      style={preview ? { backgroundImage: `url(${preview})` } : undefined}
    >
      <canvas
        ref={ref}
        data-pulled
        data-poster={covered ? "" : undefined}
        className="block size-full"
      />
    </span>
  );
}

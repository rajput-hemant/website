"use client";

import * as React from "react";
import type { CropName } from "@/flavors/ebru/lib/marbling/raster";
import { recipeState } from "@/flavors/ebru/lib/marbling/recipe-store";
import { cn } from "@/flavors/ebru/lib/utils";

type Painter = typeof import("./painter");

let painter: Promise<Painter> | null = null;
const loadPainter = () => (painter ??= import("./painter"));

/** Sheets not yet pulled (never near the view): paper wants them all. */
const unpulled = new Map<HTMLCanvasElement, { pull: string; crop: CropName }>();

/**
 * The bath's posters, with the sheet each shows on screen (`pull`, made
 * only as far as the reader's step) and the sheet paper wants (`paper`,
 * the whole sheet as the book keeps it). `shown` is the one last queued.
 */
type PosterJob = {
  pull: string;
  paper: string;
  crop: CropName;
  shown: string | null;
  /** Its last box on screen: paper hides a poster until it is pulled. */
  box: { width: number; height: number } | undefined;
};
const posters = new Map<HTMLCanvasElement, PosterJob>();

/**
 * Before the page prints, every sheet not yet pulled is pulled, and each
 * poster is pulled whole, never as far as a step or half made (a print in
 * the first second gets the finished sheet); all of it at once, in the
 * same task (the painter is loaded with the first poster, so it is there
 * to answer). A poster holding the reader's own work (`live`, copied from
 * the bath) is left as it is. After the print the posters go back to the
 * step on screen.
 */
function toPaper(p: Painter) {
  for (const [canvas, job] of unpulled)
    if (!posters.has(canvas)) p.enqueue(canvas, job.pull, job.crop);
  unpulled.clear();
  const { taken, empty } = recipeState();
  const theirs = taken && !empty;
  for (const [canvas, job] of posters) {
    const done = canvas.dataset.pulled;
    if (done === "live" && theirs) continue;
    if (job.shown === job.paper && (done === "gpu" || done === "script"))
      continue;
    job.shown = job.paper;
    p.enqueue(canvas, job.paper, job.crop, job.box);
  }
  p.flush();
}

function backFromPaper(p: Painter) {
  for (const [canvas, job] of posters) {
    if (job.shown === job.pull || canvas.dataset.pulled === "live") continue;
    if (document.documentElement.dataset.ebBath !== undefined) continue;
    job.shown = job.pull;
    p.enqueue(canvas, job.pull, job.crop);
  }
}

let printing = false;
/** Held, so its listener lives as long as the page. */
let printMedia: MediaQueryList | null = null;
function watchPrint() {
  if (printing) return;
  printing = true;
  const before = () => {
    void loadPainter().then(toPaper);
  };
  const after = () => {
    void loadPainter().then(backFromPaper);
  };
  window.addEventListener("beforeprint", before);
  window.addEventListener("afterprint", after);
  printMedia = window.matchMedia("print");
  printMedia.addEventListener("change", (e) => {
    if (e.matches) before();
    else after();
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
  paper,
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
  /** The whole sheet, for paper, where the screen shows it part made. */
  paper?: string | undefined;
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
    const job: PosterJob | null = covered
      ? { pull, paper: paper ?? pull, crop, shown: null, box: undefined }
      : null;
    const measure = () => {
      if (job && canvas.offsetWidth > 0)
        job.box = { width: canvas.offsetWidth, height: canvas.offsetHeight };
    };
    measure();
    if (job) {
      posters.set(canvas, job);
      // Loaded now, so a print at any moment is answered in its own task.
      void loadPainter();
    }
    const bathOver = () =>
      covered && document.documentElement.dataset.ebBath !== undefined;
    const queue = () => {
      const width = canvas.offsetWidth;
      if (!width || (painted && width < painted * 1.25)) return;
      if (bathOver()) return;
      painted = width;
      unpulled.delete(canvas);
      if (job) job.shown = pull;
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
      measure();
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
      posters.delete(canvas);
      seen.disconnect();
      sized.disconnect();
      void painter?.then((p) => p.dequeue(canvas));
    };
  }, [pull, crop, covered, paper]);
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

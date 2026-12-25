"use client";

import * as React from "react";
import { cn } from "@/flavors/maquette/lib/utils";

import type { ReviewItem } from "./review-table";

export type { ReviewItem };

const ReviewTable = React.lazy(() =>
  import("./review-table").then((m) => ({ default: m.ReviewTable }))
);

/**
 * The review table, loaded on its own after the page: the drawing, the
 * board and the pick wiring stay out of Ask's and Lab's first load. The
 * placeholder holds the figure's boxes, so nothing moves when it arrives.
 */
export function LazyReviewTable(
  props: React.ComponentProps<typeof ReviewTable>
) {
  return (
    <React.Suspense
      fallback={
        // The same boxes as the table, so their sizes follow the same text.
        <div aria-hidden className="invisible grid gap-3">
          <figure className="m-0">
            <div
              className={cn("aspect-[16/10] w-full", props.stageClassName)}
            />
            <figcaption className="pt-3 caps">
              On the plinth{" "}
              <b className="font-sans text-sm font-medium tracking-normal normal-case">
                {props.label}
              </b>
            </figcaption>
          </figure>
          {props.legend}
        </div>
      }
    >
      <ReviewTable {...props} />
    </React.Suspense>
  );
}

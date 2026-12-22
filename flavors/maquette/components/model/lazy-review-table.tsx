"use client";

import * as React from "react";

import type { ReviewItem } from "./review-table";

export type { ReviewItem };

const ReviewTable = React.lazy(() =>
  import("./review-table").then((m) => ({ default: m.ReviewTable }))
);

/**
 * The review table, loaded on its own after the page: the drawing, the
 * board and the pick wiring stay out of Ask's and Lab's first load. The
 * placeholder holds the stage's box, so nothing moves when it arrives.
 */
export function LazyReviewTable(
  props: React.ComponentProps<typeof ReviewTable>
) {
  return (
    <React.Suspense
      fallback={
        <div aria-hidden className="grid gap-3">
          <div
            className={
              props.stageClassName
                ? `w-full ${props.stageClassName}`
                : "aspect-[16/10] w-full"
            }
          />
          <div className="h-[1.75rem]" />
          {props.legend ? <div className="min-h-6" /> : null}
        </div>
      }
    >
      <ReviewTable {...props} />
    </React.Suspense>
  );
}

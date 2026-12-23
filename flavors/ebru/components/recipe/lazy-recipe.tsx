"use client";

import type * as React from "react";
import dynamic from "next/dynamic";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

const RecipeHand = dynamic(
  () => import("./recipe-hand").then((mod) => mod.RecipeHand),
  { ssr: false }
);

const PullBench = dynamic(
  () => import("./pull-bench").then((mod) => mod.PullBench),
  { ssr: false }
);

const StillBench = dynamic(
  () => import("./pull-bench").then((mod) => mod.StillBench),
  { ssr: false }
);

type HandProps = React.ComponentProps<typeof RecipeHand>;

/** The recipe's reader and tools, once the browser is idle; the row keeps its height meanwhile. */
export function LazyRecipeHand(props: HandProps) {
  const ready = useIdleReady();
  return (
    <div className="eb-recipe-slot" data-print="hide">
      {ready ? <RecipeHand {...props} /> : null}
    </div>
  );
}

/**
 * The pull, once idle: the live bench where the live bath is, and the
 * still one (the sheet as the book keeps it) where the bath is held
 * still; CSS shows one of the two, and both keep the same height.
 */
export function LazyPullBench({
  figure,
  ...props
}: React.ComponentProps<typeof PullBench> & { figure: string }) {
  const ready = useIdleReady();
  return (
    <>
      <div className="eb-live-only eb-bench-slot" data-print="hide">
        {ready ? <PullBench {...props} /> : null}
      </div>
      <div className="eb-still-only eb-bench-slot" data-print="hide">
        {ready ? <StillBench {...props} figure={figure} /> : null}
      </div>
    </>
  );
}

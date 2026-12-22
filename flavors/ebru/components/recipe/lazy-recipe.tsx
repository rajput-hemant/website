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

/** The pull, once idle; only where the live bath is (CSS hides it otherwise). */
export function LazyPullBench(props: React.ComponentProps<typeof PullBench>) {
  const ready = useIdleReady();
  return (
    <div className="eb-live-only" data-print="hide">
      {ready ? <PullBench {...props} /> : null}
    </div>
  );
}

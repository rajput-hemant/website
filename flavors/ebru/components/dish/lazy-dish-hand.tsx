"use client";

import type * as React from "react";
import dynamic from "next/dynamic";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

const DishHand = dynamic(
  () => import("./dish-hand").then((mod) => mod.DishHand),
  { ssr: false }
);

/**
 * The dish's hand, once the browser is idle, so none of it is in the
 * page's first chunks. Its row keeps its height meanwhile.
 */
export function LazyDishHand(props: React.ComponentProps<typeof DishHand>) {
  const ready = useIdleReady();
  return (
    <div className="eb-dish-controls" data-print="hide">
      {ready ? <DishHand {...props} /> : null}
    </div>
  );
}

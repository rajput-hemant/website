"use client";

import dynamic from "next/dynamic";

/** The lift's hand and its tray stay out of the first chunks: the still figure is already there. */
export const LazyLiftHand = dynamic(
  () => import("./lift-hand").then((mod) => mod.LiftHand),
  { ssr: false }
);

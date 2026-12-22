"use client";

import dynamic from "next/dynamic";

/** The guide's driver waits for its own chunk: the plan's stops are links that work without it. */
export const LazyGuideDriver = dynamic(
  () => import("./guide-driver").then((mod) => mod.GuideDriver),
  { ssr: false }
);

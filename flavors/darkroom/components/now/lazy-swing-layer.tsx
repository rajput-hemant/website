"use client";

import dynamic from "next/dynamic";

/** The drying line's swing, loaded after the page: the prints are already hung. */
export const LazySwingLayer = dynamic(
  () => import("./swing-layer").then((mod) => mod.SwingLayer),
  { ssr: false }
);

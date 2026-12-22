"use client";

import dynamic from "next/dynamic";

/** The matrix's sorting and re-weaving, loaded after the page is interactive. */
export const LazyMatrixControls = dynamic(
  () => import("./matrix-controls").then((mod) => mod.MatrixControls),
  { ssr: false }
);

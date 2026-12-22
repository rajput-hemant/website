"use client";

import dynamic from "next/dynamic";

/** Follows the section being read on the test strip, loaded after the page. */
export const LazyStripProgress = dynamic(
  () => import("./strip-progress").then((mod) => mod.StripProgress),
  { ssr: false }
);

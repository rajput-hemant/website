"use client";

import dynamic from "next/dynamic";

/** The band marker, loaded after the page is interactive. */
export const LazyBandProgress = dynamic(
  () => import("./band-progress").then((mod) => mod.BandProgress),
  { ssr: false }
);

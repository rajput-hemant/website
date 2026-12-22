"use client";

import dynamic from "next/dynamic";

/** The threading draft's highlighting, loaded after the page is interactive. */
export const LazyDraftLift = dynamic(
  () => import("./draft-lift").then((mod) => mod.DraftLift),
  { ssr: false }
);

"use client";

import dynamic from "next/dynamic";

/** The thread reader, loaded after the page is interactive. */
export const LazyThreadReader = dynamic(
  () => import("./thread-reader").then((mod) => mod.ThreadReader),
  { ssr: false }
);

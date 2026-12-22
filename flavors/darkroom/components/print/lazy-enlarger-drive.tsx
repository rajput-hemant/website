"use client";

import dynamic from "next/dynamic";

/** The enlarger's drive, loaded after the page: the markup is already there. */
export const LazyEnlargerDrive = dynamic(
  () => import("./enlarger-drive").then((mod) => mod.EnlargerDrive),
  { ssr: false }
);

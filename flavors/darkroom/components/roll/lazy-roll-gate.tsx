"use client";

import dynamic from "next/dynamic";

/** The gate on /work, loaded after the page: it only marks frames already there. */
export const LazyRollGate = dynamic(
  () => import("./roll-gate").then((mod) => mod.RollGate),
  { ssr: false }
);

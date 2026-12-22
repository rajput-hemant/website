"use client";

import dynamic from "next/dynamic";

/** The clock's code waits for the browser: the bar's static reading is already on the page. */
export const LazyMissionClock = dynamic(
  () => import("./mission-clock").then((mod) => mod.MissionClock),
  { ssr: false }
);

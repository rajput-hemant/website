"use client";

import dynamic from "next/dynamic";

/*
 * The loader and the shared scene store are not needed for first paint: the
 * drawn poster already fills the slot, and the scene waits for load and idle.
 */
export const LazySceneLoader = dynamic(
  () => import("./scene-loader").then((mod) => mod.SceneLoader),
  { ssr: false }
);

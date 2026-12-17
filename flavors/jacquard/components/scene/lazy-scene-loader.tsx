"use client";

import dynamic from "next/dynamic";

/*
 * The loader, the shared mount hook and the scene store are not needed for
 * first paint: the poster already fills the slot, and the scene itself waits
 * for load and idle. So they stay out of the initial chunks too, and with
 * them the inspect controls, which only act on a live scene.
 */
export const LazySceneLoader = dynamic(
  () => import("./scene-loader").then((mod) => mod.SceneLoader),
  { ssr: false }
);

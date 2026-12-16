"use client";

import { LazySceneLoader } from "@/flavors/lens/components/scene/lazy-scene-loader";
import type { SceneRoute } from "@/flavors/lens/lib/scene/pose";

import { useMotionOn } from "@/components/semantic/use-root-data";

/**
 * The glass only when things may move: with reduced motion (the OS or the
 * Motion switch) the bench keeps its drawn lens, and three.js never loads.
 */
export function SceneGate({ route }: { route: SceneRoute }) {
  return useMotionOn() ? <LazySceneLoader route={route} /> : null;
}

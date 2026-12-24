"use client";

import { PosterRake } from "@/flavors/raking/components/garden/poster-rake";

import { useSceneStore } from "@/lib/scene/store";
import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";
import { useMotionOn } from "@/components/semantic/use-root-data";

const importScene = () => import("./scene-root");

/**
 * The host the shared mount hook lends the session canvas to. Raking and
 * settling are motion, so with motion off (or reduced) it never mounts and
 * the drawn plate stays: the same garden, still. Turning motion off later
 * unmounts the host, which hands the slot back to the drawing. Where the
 * scene cannot run (no WebGL, or the monitor stepped a slow device down to
 * the poster), the drawing itself takes the rake, so raking never ends.
 */
export function SceneLoader({
  route,
  stillRake = true,
  className,
}: {
  route: string;
  /** Whether the drawn plate takes the rake where the scene cannot run. */
  stillRake?: boolean;
  className?: string;
}) {
  const motion = useMotionOn();
  const still = useSceneStore((s) => s.tier === 0);
  if (!motion) return null;
  return (
    <>
      <LiveScene route={route} className={className} />
      {still && stillRake ? <PosterRake /> : null}
    </>
  );
}

function LiveScene({
  route,
  className,
}: {
  route: string;
  className?: string | undefined;
}) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  return (
    <div
      ref={rootRef}
      data-scene-root
      data-scene-live={live ? "" : undefined}
      className={className ?? "absolute inset-0"}
    >
      <div ref={hostRef} aria-hidden className="absolute inset-0" />
    </div>
  );
}

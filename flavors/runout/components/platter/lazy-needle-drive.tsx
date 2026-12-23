"use client";

import dynamic from "next/dynamic";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

import type { NeedleTrack } from "./needle-drive";

const NeedleDrive = dynamic(
  () => import("./needle-drive").then((mod) => mod.NeedleDrive),
  { ssr: false }
);

/**
 * The needle waits for idle: until then the track list's links already
 * jump to each section, and only the record's part is missing.
 */
export function LazyNeedleDrive(props: {
  tracks: readonly NeedleTrack[];
  surfaceSelector: string;
}) {
  return useIdleReady() ? <NeedleDrive {...props} /> : null;
}

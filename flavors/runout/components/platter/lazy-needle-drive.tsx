"use client";

import dynamic from "next/dynamic";
import type { NeedleBand, NeedleNote } from "@/flavors/runout/lib/needle";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

const NeedleDrive = dynamic(
  () => import("./needle-drive").then((mod) => mod.NeedleDrive),
  { ssr: false }
);

/**
 * The needle waits for idle: until then the track list's links already
 * jump to the notes each band plays, and the readout shows the lead-in.
 */
export function LazyNeedleDrive(props: {
  bands: readonly NeedleBand[];
  notes: readonly NeedleNote[];
  surfaceSelector: string;
}) {
  return useIdleReady() ? <NeedleDrive {...props} /> : null;
}

"use client";

import dynamic from "next/dynamic";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

const SwayHand = dynamic(
  () => import("./sway-hand").then((mod) => mod.SwayHand),
  { ssr: false }
);

/** The air over the drying line, once the browser is idle. */
export function LazySwayHand() {
  const ready = useIdleReady();
  return ready ? <SwayHand /> : null;
}

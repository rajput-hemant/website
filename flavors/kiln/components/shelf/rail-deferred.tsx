"use client";

import dynamic from "next/dynamic";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

const RailDriver = dynamic(
  () => import("./rail-driver").then((mod) => mod.RailDriver),
  { ssr: false }
);

/** The shelf's driver waits for idle, so none of it is in the initial chunks. */
export function RailDeferred(props: {
  boards: Record<string, string>;
  names: Record<string, string>;
}) {
  return useIdleReady() ? <RailDriver {...props} /> : null;
}

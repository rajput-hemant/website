"use client";

import dynamic from "next/dynamic";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

const CrateDig = dynamic(
  () => import("./crate-dig").then((mod) => mod.CrateDig),
  { ssr: false }
);

/**
 * The dig layer waits for idle, so none of it is in the first paint: until
 * then the crate is already standing, its front sleeve and every link work,
 * and only the flipping is missing.
 */
export function LazyCrateDig({ id }: { id: string }) {
  return useIdleReady() ? <CrateDig id={id} /> : null;
}

"use client";

import * as React from "react";
import dynamic from "next/dynamic";

import { useIdleReady } from "@/components/semantic/use-idle-ready";

const PosterSwap = dynamic(
  () => import("./poster-swap").then((mod) => mod.PosterSwap),
  { ssr: false }
);

/**
 * The still's hover swap waits for idle, and its art code with it, so the
 * page's first JS never carries the drawing. It finds its slot from the
 * marker it renders, so the Stage stays a server component.
 */
export function LazyPosterSwap() {
  const ready = useIdleReady();
  const [slot, setSlot] = React.useState<HTMLElement | null>(null);
  const mark = React.useCallback((el: HTMLSpanElement | null) => {
    setSlot(el?.closest<HTMLElement>("[data-scene-slot]") ?? null);
  }, []);
  return (
    <>
      <span ref={mark} hidden />
      {ready && slot ? <PosterSwap slot={slot} /> : null}
    </>
  );
}

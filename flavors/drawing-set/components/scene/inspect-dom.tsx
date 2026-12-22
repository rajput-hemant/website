"use client";

import type * as React from "react";
import { cn } from "@/flavors/drawing-set/lib/utils";

import {
  InspectControl,
  InspectHint,
} from "@/components/semantic/scene/inspect-control";

/**
 * The desk's keyboard twin (bottom right, shown on focus) and the one-time
 * hint, set as a drawing note in the slot's bottom-left corner so it never
 * sits on the linework. On home the host stops short of the drawers nav.
 */
export default function InspectDom({
  target,
  home,
}: {
  target: React.RefObject<HTMLElement | null>;
  home: boolean;
}) {
  return (
    <>
      <InspectControl
        target={target}
        className={cn(
          // Top right from 768px: the sheet index holds the bottom right.
          "pointer-events-none absolute right-3 bottom-3 z-20 flex gap-1 opacity-0 focus-within:bg-ground/90 focus-within:opacity-100 md:top-5 md:right-6 md:bottom-auto",
          home && "md:top-auto md:right-auto md:bottom-6 md:left-6"
        )}
        buttonClassName="size-11 border border-line-strong text-lg text-ink outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
      />
      {/* A drawing note in the slot's corner, off the drawing itself; it goes once the view has been turned. */}
      <InspectHint
        target={target}
        className="pointer-events-none absolute top-3 left-3 z-20 m-0 max-w-[calc(100%-1.5rem)] font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase before:mr-2 before:text-accent before:content-['Note_1'] md:top-5 md:left-6"
      />
    </>
  );
}

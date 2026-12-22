import * as React from "react";
import { cn } from "@/flavors/jacquard/lib/utils";

import { pad2 } from "@/lib/pad2";

/**
 * The head of a band of cloth on a long page: a selvedge tab with the band's
 * number on the left edge, the title, and its catalogue line. The same tab
 * marks the bands of a project page, so a band reads the same everywhere.
 */
export function BandHead({
  id,
  band,
  title,
  aside,
  className,
}: {
  id: string;
  band: number;
  title: React.ReactNode;
  /** Mono catalogue line. */
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-5 gap-y-2 border-b border-rule-strong pb-4",
        className
      )}
    >
      <p className="row-span-2 rotate-180 self-stretch rounded-[2px] bg-ink px-1.5 py-2 font-mono text-[0.625rem] tracking-[0.12em] text-ground uppercase [writing-mode:vertical-rl]">
        Band {pad2(band)}
      </p>
      <h2 id={id} className="text-h2">
        {title}
      </h2>
      {aside ? <p className="label">{aside}</p> : null}
    </div>
  );
}
